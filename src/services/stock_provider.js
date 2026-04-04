/**
 * stock_provider.js — React-compatible state provider for trading system.
 *
 * Bridges the service layer to React components via event-driven updates.
 * Separated state concerns: price, candles, signals, positions, orders.
 * All updates throttled at 100ms to prevent UI lag.
 */

const THROTTLE_MS = 100;

export class StockProvider {
  constructor() {
    // ── Separate state stores ──
    this._priceState = new Map();      // symbol → { price, change, changePercent, timestamp }
    this._candleState = new Map();     // `${symbol}:${tf}` → { live: Candle|null, closed: Candle[] }
    this._signalState = new Map();     // symbol → Signal
    this._positionState = new Map();   // symbol → Position
    this._orderState = [];             // Order[]
    this._connectionStatus = 'disconnected';
    this._balance = 0;

    // ── Listeners per state type ──
    this._priceListeners = new Set();
    this._candleListeners = new Set();
    this._signalListeners = new Set();
    this._positionListeners = new Set();
    this._orderListeners = new Set();
    this._statusListeners = new Set();
    this._balanceListeners = new Set();

    // ── Throttle tracking ──
    this._priceThrottleTimer = null;
    this._priceThrottlePending = false;
    this._candleThrottleTimer = null;
    this._candleThrottlePending = false;
  }

  // ─── PRICE STATE ─────────────────────────────────────────────────────────

  /**
   * Update price for a symbol. Called by app_initializer on each tick.
   */
  updatePrice(symbol, price, timestamp) {
    const sym = symbol.toUpperCase();
    const prev = this._priceState.get(sym);

    const prevPrice = prev ? prev.price : price;
    const change = price - prevPrice;
    const changePercent = prevPrice !== 0 ? (change / prevPrice) * 100 : 0;

    this._priceState.set(sym, {
      price,
      change: Math.round(change * 100) / 100,
      changePercent: Math.round(changePercent * 100) / 100,
      timestamp,
      previousPrice: prevPrice,
    });

    this._throttledEmit('price');
  }

  /**
   * Get current price state for a symbol.
   */
  getPrice(symbol) {
    return this._priceState.get(symbol.toUpperCase()) || null;
  }

  /**
   * Get all prices.
   */
  getAllPrices() {
    const result = {};
    for (const [sym, data] of this._priceState) {
      result[sym] = { ...data };
    }
    return result;
  }

  /**
   * Listen for price changes.
   * @param {Function} callback - receives { symbol, price, change, changePercent }
   * @returns {Function} unsubscribe
   */
  onPriceChange(callback) {
    this._priceListeners.add(callback);
    return () => this._priceListeners.delete(callback);
  }

  // ─── CANDLE STATE ────────────────────────────────────────────────────────

  /**
   * Update live candle snapshot.
   */
  updateLiveCandle(symbol, timeframe, candle) {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    if (!this._candleState.has(key)) {
      this._candleState.set(key, { live: null, closed: [] });
    }
    this._candleState.get(key).live = candle;
    this._throttledEmit('candle');
  }

  /**
   * Append a closed candle.
   */
  appendClosedCandle(symbol, timeframe, candle) {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    if (!this._candleState.has(key)) {
      this._candleState.set(key, { live: null, closed: [] });
    }
    const state = this._candleState.get(key);
    state.closed.push(candle);

    // Cap at 500
    if (state.closed.length > 500) {
      state.closed = state.closed.slice(-500);
    }

    this._throttledEmit('candle');
  }

  /**
   * Get candle state for a symbol + timeframe.
   */
  getCandles(symbol, timeframe) {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    return this._candleState.get(key) || { live: null, closed: [] };
  }

  onCandleChange(callback) {
    this._candleListeners.add(callback);
    return () => this._candleListeners.delete(callback);
  }

  // ─── SIGNAL STATE ────────────────────────────────────────────────────────

  updateSignal(signal) {
    this._signalState.set(signal.symbol.toUpperCase(), signal);
    // Signals emit immediately (not throttled — they're infrequent)
    for (const cb of this._signalListeners) {
      try { cb(signal); } catch (_) { /* ignore */ }
    }
  }

  getSignal(symbol) {
    return this._signalState.get(symbol.toUpperCase()) || null;
  }

  getAllSignals() {
    const result = {};
    for (const [sym, signal] of this._signalState) {
      result[sym] = signal;
    }
    return result;
  }

  onSignalChange(callback) {
    this._signalListeners.add(callback);
    return () => this._signalListeners.delete(callback);
  }

  // ─── POSITION STATE ──────────────────────────────────────────────────────

  updatePosition(position) {
    if (position.quantity <= 0) {
      this._positionState.delete(position.symbol.toUpperCase());
    } else {
      this._positionState.set(position.symbol.toUpperCase(), { ...position });
    }
    for (const cb of this._positionListeners) {
      try { cb(position); } catch (_) { /* ignore */ }
    }
  }

  getPosition(symbol) {
    return this._positionState.get(symbol.toUpperCase()) || null;
  }

  getAllPositions() {
    return [...this._positionState.values()];
  }

  onPositionChange(callback) {
    this._positionListeners.add(callback);
    return () => this._positionListeners.delete(callback);
  }

  // ─── ORDER STATE ─────────────────────────────────────────────────────────

  updateOrder(order) {
    // Update in list or append
    const idx = this._orderState.findIndex(o => o.id === order.id);
    if (idx >= 0) {
      this._orderState[idx] = order;
    } else {
      this._orderState.push(order);
    }

    for (const cb of this._orderListeners) {
      try { cb(order); } catch (_) { /* ignore */ }
    }
  }

  getOrders() {
    return [...this._orderState];
  }

  onOrderChange(callback) {
    this._orderListeners.add(callback);
    return () => this._orderListeners.delete(callback);
  }

  // ─── BALANCE ─────────────────────────────────────────────────────────────

  updateBalance(balance) {
    this._balance = balance;
    for (const cb of this._balanceListeners) {
      try { cb(balance); } catch (_) { /* ignore */ }
    }
  }

  getBalance() {
    return this._balance;
  }

  onBalanceChange(callback) {
    this._balanceListeners.add(callback);
    return () => this._balanceListeners.delete(callback);
  }

  // ─── CONNECTION STATUS ───────────────────────────────────────────────────

  updateConnectionStatus(status) {
    this._connectionStatus = status;
    for (const cb of this._statusListeners) {
      try { cb(status); } catch (_) { /* ignore */ }
    }
  }

  getConnectionStatus() {
    return this._connectionStatus;
  }

  onStatusChange(callback) {
    this._statusListeners.add(callback);
    return () => this._statusListeners.delete(callback);
  }

  // ─── CLEANUP ─────────────────────────────────────────────────────────────

  /**
   * Clear state for a symbol (used when switching symbols).
   */
  clearSymbol(symbol) {
    const sym = symbol.toUpperCase();
    this._priceState.delete(sym);
    this._signalState.delete(sym);
    // Don't clear positions — those persist
    // Clear candle state for this symbol
    for (const key of this._candleState.keys()) {
      if (key.startsWith(`${sym}:`)) {
        this._candleState.delete(key);
      }
    }
  }

  destroy() {
    clearTimeout(this._priceThrottleTimer);
    clearTimeout(this._candleThrottleTimer);
    this._priceState.clear();
    this._candleState.clear();
    this._signalState.clear();
    this._positionState.clear();
    this._orderState = [];
    this._priceListeners.clear();
    this._candleListeners.clear();
    this._signalListeners.clear();
    this._positionListeners.clear();
    this._orderListeners.clear();
    this._statusListeners.clear();
    this._balanceListeners.clear();
  }

  // ─── THROTTLE ────────────────────────────────────────────────────────────

  _throttledEmit(type) {
    if (type === 'price') {
      if (this._priceThrottleTimer) {
        this._priceThrottlePending = true;
        return;
      }
      this._flushPriceListeners();
      this._priceThrottleTimer = setTimeout(() => {
        this._priceThrottleTimer = null;
        if (this._priceThrottlePending) {
          this._priceThrottlePending = false;
          this._flushPriceListeners();
        }
      }, THROTTLE_MS);
    }

    if (type === 'candle') {
      if (this._candleThrottleTimer) {
        this._candleThrottlePending = true;
        return;
      }
      this._flushCandleListeners();
      this._candleThrottleTimer = setTimeout(() => {
        this._candleThrottleTimer = null;
        if (this._candleThrottlePending) {
          this._candleThrottlePending = false;
          this._flushCandleListeners();
        }
      }, THROTTLE_MS);
    }
  }

  _flushPriceListeners() {
    const snapshot = this.getAllPrices();
    for (const cb of this._priceListeners) {
      try { cb(snapshot); } catch (_) { /* ignore */ }
    }
  }

  _flushCandleListeners() {
    for (const cb of this._candleListeners) {
      try { cb(); } catch (_) { /* ignore */ }
    }
  }
}

// Singleton
let _instance = null;
export function getStockProvider() {
  if (!_instance) {
    _instance = new StockProvider();
  }
  return _instance;
}
