/**
 * models.js — Core data structures for real-time trading system
 * All models are immutable-style plain objects with factory functions.
 * No classes to avoid serialization issues and keep things simple.
 */

// ─── TICK ────────────────────────────────────────────────────────────────────

/**
 * @param {Object} params
 * @param {string} params.symbol
 * @param {number} params.price
 * @param {number} params.volume
 * @param {number} params.timestamp - epoch ms
 * @param {number} [params.sequenceId] - monotonic sequence for dedup/ordering
 * @returns {Object} Tick
 */
export function createTick({ symbol, price, volume, timestamp, sequenceId = 0 }) {
  return Object.freeze({
    symbol,
    price: Number(price),
    volume: Number(volume),
    timestamp: Number(timestamp),
    sequenceId: Number(sequenceId),
  });
}

// ─── CANDLE ──────────────────────────────────────────────────────────────────

/**
 * @param {Object} params
 * @param {string} params.symbol
 * @param {number} params.open
 * @param {number} params.high
 * @param {number} params.low
 * @param {number} params.close
 * @param {number} params.volume
 * @param {number} params.timestamp - candle open time (epoch ms)
 * @param {number} params.timeframeMs - candle duration in ms
 * @param {boolean} params.isClosed
 * @returns {Object} Candle
 */
export function createCandle({ symbol, open, high, low, close, volume, timestamp, timeframeMs, isClosed }) {
  return Object.freeze({
    symbol,
    open: Number(open),
    high: Number(high),
    low: Number(low),
    close: Number(close),
    volume: Number(volume),
    timestamp: Number(timestamp),
    timeframeMs: Number(timeframeMs),
    isClosed: Boolean(isClosed),
  });
}

// ─── CANDLE (mutable builder for in-progress candle) ─────────────────────────

export function createMutableCandle({ symbol, open, timestamp, timeframeMs }) {
  return {
    symbol,
    open: Number(open),
    high: Number(open),
    low: Number(open),
    close: Number(open),
    volume: 0,
    timestamp: Number(timestamp),
    timeframeMs: Number(timeframeMs),
    isClosed: false,

    applyTick(tick) {
      this.close = tick.price;
      if (tick.price > this.high) this.high = tick.price;
      if (tick.price < this.low) this.low = tick.price;
      this.volume += tick.volume;
    },

    freeze() {
      return createCandle({
        symbol: this.symbol,
        open: this.open,
        high: this.high,
        low: this.low,
        close: this.close,
        volume: this.volume,
        timestamp: this.timestamp,
        timeframeMs: this.timeframeMs,
        isClosed: this.isClosed,
      });
    },
  };
}

// ─── TIMEFRAMES ──────────────────────────────────────────────────────────────

export const TIMEFRAMES = Object.freeze({
  '1m': 60 * 1000,
  '5m': 5 * 60 * 1000,
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
});

// ─── SIGNAL ──────────────────────────────────────────────────────────────────

/**
 * @param {Object} params
 * @param {string} params.symbol
 * @param {'BUY'|'SELL'|'HOLD'} params.action
 * @param {number} params.confidence - 0 to 1
 * @param {string} params.reason
 * @param {number} params.price - price at signal time
 * @param {number} params.timestamp
 * @param {Object} [params.indicators] - { rsi, ema9, ema21, breakout }
 * @returns {Object} Signal
 */
export function createSignal({ symbol, action, confidence, reason, price, timestamp, indicators = {} }) {
  return Object.freeze({
    symbol,
    action,
    confidence: Math.max(0, Math.min(1, Number(confidence))),
    reason,
    price: Number(price),
    timestamp: Number(timestamp),
    indicators: Object.freeze({ ...indicators }),
  });
}

// ─── ORDER ───────────────────────────────────────────────────────────────────

let _orderIdCounter = Date.now();

/**
 * @param {Object} params
 * @param {string} params.symbol
 * @param {'BUY'|'SELL'} params.side
 * @param {'MARKET'|'LIMIT'} params.type
 * @param {number} params.quantity
 * @param {number} [params.limitPrice]
 * @param {number} params.triggerPrice - for SL orders
 * @param {number} [params.trailingStopPercent]
 * @returns {Object} Order
 */
export function createOrder({
  symbol,
  side,
  type,
  quantity,
  limitPrice = null,
  triggerPrice = null,
  trailingStopPercent = null,
}) {
  if (!symbol || typeof symbol !== 'string') throw new Error('Order: invalid symbol');
  if (side !== 'BUY' && side !== 'SELL') throw new Error('Order: side must be BUY or SELL');
  if (type !== 'MARKET' && type !== 'LIMIT') throw new Error('Order: type must be MARKET or LIMIT');
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Order: quantity must be > 0');
  if (type === 'LIMIT' && (!Number.isFinite(limitPrice) || limitPrice <= 0)) {
    throw new Error('Order: LIMIT order requires limitPrice > 0');
  }

  return Object.freeze({
    id: `ORD-${++_orderIdCounter}`,
    symbol,
    side,
    type,
    quantity: Math.floor(quantity),
    limitPrice: limitPrice ? Number(limitPrice) : null,
    triggerPrice: triggerPrice ? Number(triggerPrice) : null,
    trailingStopPercent: trailingStopPercent ? Number(trailingStopPercent) : null,
    status: 'PENDING', // PENDING → OPEN → EXECUTED | CANCELLED | REJECTED
    filledQty: 0,
    filledPrice: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
}

// ─── POSITION ────────────────────────────────────────────────────────────────

/**
 * @param {Object} params
 * @param {string} params.symbol
 * @param {number} params.quantity
 * @param {number} params.avgPrice
 * @param {'LONG'|'SHORT'} params.side
 * @returns {Object} Position
 */
export function createPosition({ symbol, quantity, avgPrice, side = 'LONG' }) {
  return {
    symbol,
    quantity: Number(quantity),
    avgPrice: Number(avgPrice),
    side,
    unrealizedPnl: 0,
    realizedPnl: 0,
    trailingStop: null, // { percent, highWaterMark, triggerPrice }
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/**
 * Align timestamp to candle boundary
 */
export function alignToTimeframe(timestampMs, timeframeMs) {
  return Math.floor(timestampMs / timeframeMs) * timeframeMs;
}

/**
 * Round price to 2 decimal places
 */
export function roundPrice(price) {
  return Math.round(price * 100) / 100;
}
