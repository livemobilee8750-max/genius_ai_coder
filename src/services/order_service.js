/**
 * order_service.js — Production order management with trailing stop-loss.
 *
 * Features:
 * - Manual trigger only (no auto-execute from AI)
 * - Trailing SL: instant activation, moves ONLY in profit, tick-level accuracy
 * - Position averaging (add to existing)
 * - Partial close and full close
 * - Race condition protection via execution lock
 * - Limit order queue with price matching
 * - Complete order validation
 */

import { createOrder, createPosition, roundPrice } from './models.js';

const EXECUTION_LOCK_TIMEOUT_MS = 5000;

export class OrderService {
  constructor() {
    this._positions = new Map();        // symbol → Position
    this._pendingOrders = new Map();    // orderId → Order
    this._executedOrders = [];          // history
    this._executionLock = new Set();    // symbols currently being executed
    this._balance = 0;
    this._orderListeners = new Set();   // order status change listeners
    this._positionListeners = new Set(); // position change listeners
  }

  // ─── LIFECYCLE ───────────────────────────────────────────────────────────

  /**
   * Initialize with starting balance and optional existing positions.
   */
  initialize(balance, positions = []) {
    this._balance = Number(balance);
    this._positions.clear();
    for (const pos of positions) {
      this._positions.set(pos.symbol.toUpperCase(), { ...pos });
    }
  }

  // ─── ORDER PLACEMENT ────────────────────────────────────────────────────

  /**
   * Place a new order. Validates everything before accepting.
   * MARKET orders execute immediately at provided market price.
   * LIMIT orders are queued until price matches.
   *
   * @param {Object} params - order params (see createOrder)
   * @param {number} [marketPrice] - current market price (required for MARKET orders)
   * @returns {{ success: boolean, order?: Object, error?: string }}
   */
  placeOrder(params, marketPrice = null) {
    // Validate
    try {
      var order = createOrder(params); // throws on invalid params
    } catch (err) {
      return { success: false, error: err.message };
    }

    const sym = order.symbol;

    // Check execution lock (race condition protection)
    if (this._executionLock.has(sym)) {
      return { success: false, error: `Order already being executed for ${sym}` };
    }

    // Validate balance for BUY
    if (order.side === 'BUY') {
      const price = order.type === 'MARKET' ? marketPrice : order.limitPrice;
      if (!price || price <= 0) {
        return { success: false, error: 'Invalid price for order' };
      }
      const cost = price * order.quantity;
      if (cost > this._balance) {
        return { success: false, error: `Insufficient balance. Need ₹${roundPrice(cost)}, have ₹${roundPrice(this._balance)}` };
      }
    }

    // Validate holdings for SELL
    if (order.side === 'SELL') {
      const position = this._positions.get(sym);
      if (!position || position.quantity < order.quantity) {
        const have = position ? position.quantity : 0;
        return { success: false, error: `Insufficient holdings. Have ${have}, want to sell ${order.quantity}` };
      }
    }

    // Execute or queue
    if (order.type === 'MARKET') {
      if (!marketPrice || marketPrice <= 0) {
        return { success: false, error: 'Market price required for MARKET order' };
      }
      return this._executeOrder(order, marketPrice);
    }

    // LIMIT order — queue it
    const queuedOrder = { ...order, status: 'OPEN' };
    this._pendingOrders.set(order.id, queuedOrder);
    this._emitOrderUpdate(queuedOrder);
    return { success: true, order: queuedOrder };
  }

  /**
   * Cancel a pending/open order.
   */
  cancelOrder(orderId) {
    const order = this._pendingOrders.get(orderId);
    if (!order) return { success: false, error: 'Order not found or already executed' };

    const cancelled = { ...order, status: 'CANCELLED', updatedAt: Date.now() };
    this._pendingOrders.delete(orderId);
    this._executedOrders.push(cancelled);
    this._emitOrderUpdate(cancelled);
    return { success: true, order: cancelled };
  }

  // ─── TRAILING STOP-LOSS ─────────────────────────────────────────────────

  /**
   * Activate trailing stop-loss on a position.
   * Instantly sets the trigger based on current price.
   *
   * @param {string} symbol
   * @param {number} percent - trailing stop percentage (e.g. 2 for 2%)
   * @param {number} currentPrice - current market price
   * @returns {{ success: boolean, error?: string }}
   */
  activateTrailingStop(symbol, percent, currentPrice) {
    const sym = symbol.toUpperCase();
    const position = this._positions.get(sym);
    if (!position) return { success: false, error: `No position for ${sym}` };
    if (percent <= 0 || percent >= 100) return { success: false, error: 'Invalid trailing stop percent' };

    position.trailingStop = {
      percent: Number(percent),
      highWaterMark: Number(currentPrice),
      triggerPrice: roundPrice(currentPrice * (1 - percent / 100)),
    };
    position.updatedAt = Date.now();

    this._emitPositionUpdate(position);
    return { success: true };
  }

  /**
   * Process a tick for trailing stop-loss.
   * Called on EVERY tick for symbols with active trailing stops.
   * Moves trigger ONLY in profit direction.
   *
   * @param {string} symbol
   * @param {number} price - current tick price
   * @returns {{ triggered: boolean, position?: Object }}
   */
  processTickForTrailingStop(symbol, price) {
    const sym = symbol.toUpperCase();
    const position = this._positions.get(sym);
    if (!position || !position.trailingStop) {
      return { triggered: false };
    }

    const ts = position.trailingStop;

    // Update high water mark if price moved higher (LONG position)
    if (position.side === 'LONG' && price > ts.highWaterMark) {
      ts.highWaterMark = price;
      ts.triggerPrice = roundPrice(price * (1 - ts.percent / 100));
      position.updatedAt = Date.now();
      this._emitPositionUpdate(position);
    }

    // Check if stop is triggered
    if (position.side === 'LONG' && price <= ts.triggerPrice) {
      return { triggered: true, position: { ...position } };
    }

    return { triggered: false };
  }

  // ─── LIMIT ORDER MATCHING ───────────────────────────────────────────────

  /**
   * Check pending limit orders against current price.
   * Called on each tick.
   *
   * @param {string} symbol
   * @param {number} price
   */
  checkPendingOrders(symbol, price) {
    const sym = symbol.toUpperCase();

    for (const [orderId, order] of this._pendingOrders) {
      if (order.symbol !== sym || order.status !== 'OPEN') continue;

      let shouldFill = false;

      if (order.side === 'BUY' && order.type === 'LIMIT' && price <= order.limitPrice) {
        shouldFill = true;
      }
      if (order.side === 'SELL' && order.type === 'LIMIT' && price >= order.limitPrice) {
        shouldFill = true;
      }

      if (shouldFill) {
        this._executeOrder(order, price);
        this._pendingOrders.delete(orderId);
      }
    }
  }

  // ─── POSITION MANAGEMENT ────────────────────────────────────────────────

  /**
   * Get position for a symbol.
   */
  getPosition(symbol) {
    const pos = this._positions.get(symbol.toUpperCase());
    return pos ? { ...pos } : null;
  }

  /**
   * Get all positions.
   */
  getAllPositions() {
    return [...this._positions.values()].map(p => ({ ...p }));
  }

  /**
   * Update unrealized P&L for a position based on current price.
   */
  updateUnrealizedPnl(symbol, currentPrice) {
    const sym = symbol.toUpperCase();
    const position = this._positions.get(sym);
    if (!position) return;

    position.unrealizedPnl = roundPrice(
      (currentPrice - position.avgPrice) * position.quantity
    );
    position.updatedAt = Date.now();
  }

  /**
   * Get current balance.
   */
  get balance() {
    return this._balance;
  }

  /**
   * Get all pending orders.
   */
  getPendingOrders() {
    return [...this._pendingOrders.values()];
  }

  /**
   * Get execution history.
   */
  getOrderHistory() {
    return [...this._executedOrders];
  }

  // ─── LISTENERS ───────────────────────────────────────────────────────────

  onOrderUpdate(callback) {
    this._orderListeners.add(callback);
    return () => this._orderListeners.delete(callback);
  }

  onPositionUpdate(callback) {
    this._positionListeners.add(callback);
    return () => this._positionListeners.delete(callback);
  }

  // ─── CLEANUP ─────────────────────────────────────────────────────────────

  destroy() {
    this._positions.clear();
    this._pendingOrders.clear();
    this._executedOrders = [];
    this._executionLock.clear();
    this._orderListeners.clear();
    this._positionListeners.clear();
  }

  // ─── INTERNAL ────────────────────────────────────────────────────────────

  _executeOrder(order, fillPrice) {
    const sym = order.symbol;

    // Acquire lock
    if (this._executionLock.has(sym)) {
      return { success: false, error: `Execution lock active for ${sym}` };
    }
    this._executionLock.add(sym);

    // Auto-release lock after timeout (safety net)
    const lockTimer = setTimeout(() => {
      this._executionLock.delete(sym);
    }, EXECUTION_LOCK_TIMEOUT_MS);

    try {
      const executedOrder = {
        ...order,
        status: 'EXECUTED',
        filledQty: order.quantity,
        filledPrice: roundPrice(fillPrice),
        updatedAt: Date.now(),
      };

      if (order.side === 'BUY') {
        this._executeBuy(sym, order.quantity, fillPrice);
      } else {
        this._executeSell(sym, order.quantity, fillPrice);
      }

      this._executedOrders.push(executedOrder);

      // Remove from pending if it was a limit order
      this._pendingOrders.delete(order.id);

      this._emitOrderUpdate(executedOrder);
      return { success: true, order: executedOrder };
    } catch (err) {
      const rejected = { ...order, status: 'REJECTED', updatedAt: Date.now() };
      this._executedOrders.push(rejected);
      this._emitOrderUpdate(rejected);
      return { success: false, error: err.message };
    } finally {
      clearTimeout(lockTimer);
      this._executionLock.delete(sym);
    }
  }

  _executeBuy(symbol, quantity, price) {
    const cost = roundPrice(price * quantity);

    if (cost > this._balance) {
      throw new Error(`Insufficient balance: need ₹${cost}, have ₹${roundPrice(this._balance)}`);
    }

    this._balance = roundPrice(this._balance - cost);

    const existing = this._positions.get(symbol);
    if (existing) {
      // Average up/down
      const totalQty = existing.quantity + quantity;
      const totalCost = existing.avgPrice * existing.quantity + price * quantity;
      existing.avgPrice = roundPrice(totalCost / totalQty);
      existing.quantity = totalQty;
      existing.updatedAt = Date.now();
      this._emitPositionUpdate(existing);
    } else {
      const position = createPosition({
        symbol,
        quantity,
        avgPrice: price,
        side: 'LONG',
      });
      this._positions.set(symbol, position);
      this._emitPositionUpdate(position);
    }
  }

  _executeSell(symbol, quantity, price) {
    const existing = this._positions.get(symbol);
    if (!existing || existing.quantity < quantity) {
      throw new Error(`Cannot sell ${quantity} shares of ${symbol}`);
    }

    const proceeds = roundPrice(price * quantity);
    const costBasis = roundPrice(existing.avgPrice * quantity);
    const realizedPnl = roundPrice(proceeds - costBasis);

    this._balance = roundPrice(this._balance + proceeds);

    existing.quantity -= quantity;
    existing.realizedPnl = roundPrice(existing.realizedPnl + realizedPnl);
    existing.updatedAt = Date.now();

    if (existing.quantity === 0) {
      // Full close — remove position
      this._positions.delete(symbol);
      existing.trailingStop = null;
    }

    this._emitPositionUpdate(existing);
  }

  _emitOrderUpdate(order) {
    for (const cb of this._orderListeners) {
      try { cb(order); } catch (_) { /* ignore */ }
    }
  }

  _emitPositionUpdate(position) {
    for (const cb of this._positionListeners) {
      try { cb({ ...position }); } catch (_) { /* ignore */ }
    }
  }
}

// Singleton
let _instance = null;
export function getOrderService() {
  if (!_instance) {
    _instance = new OrderService();
  }
  return _instance;
}
