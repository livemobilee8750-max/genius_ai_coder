/**
 * candle_engine.js — Real-time candle formation from tick stream.
 *
 * Features:
 * - Per-symbol, per-timeframe candle building
 * - PERFECT OHLC: open = first tick, high/low tracked, close = last tick
 * - Gap filling: missing candles between last close and current tick are filled
 * - Closed candle stream: emits ONCE when a candle closes (no duplicates)
 * - Live candle stream: throttled at 100ms for UI
 * - No memory leaks: cleanup per symbol/timeframe
 */

import { createMutableCandle, createCandle, alignToTimeframe, TIMEFRAMES } from './models.js';

const LIVE_THROTTLE_MS = 100;

export class CandleEngine {
  constructor() {
    // symbol → timeframe → { currentCandle, closedCandles[], listeners }
    this._engines = new Map();
    this._closedListeners = new Map();   // `${symbol}:${tf}` → Set<callback>
    this._liveListeners = new Map();     // `${symbol}:${tf}` → { callbacks: Set, lastEmit: number }
    this._globalClosedListeners = new Set(); // receive ALL closed candles
  }

  // ─── PUBLIC API ──────────────────────────────────────────────────────────

  /**
   * Process a tick. Call this for every incoming tick.
   * Automatically routes to correct symbol/timeframe engines.
   * @param {Object} tick - { symbol, price, volume, timestamp }
   */
  processTick(tick) {
    const sym = tick.symbol.toUpperCase();
    if (!this._engines.has(sym)) return; // no engine registered for this symbol

    const tfEngines = this._engines.get(sym);

    for (const [tf, engine] of tfEngines) {
      const tfMs = TIMEFRAMES[tf];
      if (!tfMs) continue;

      const candleOpenTime = alignToTimeframe(tick.timestamp, tfMs);

      // Check if current candle should be closed
      if (engine.currentCandle && candleOpenTime > engine.currentCandle.timestamp) {
        // Close current candle
        this._closeCandle(sym, tf, engine);

        // Fill gaps between closed candle and current tick
        this._fillGaps(sym, tf, engine, candleOpenTime, tfMs);
      }

      // Start new candle if needed
      if (!engine.currentCandle || candleOpenTime > engine.currentCandle.timestamp) {
        engine.currentCandle = createMutableCandle({
          symbol: sym,
          open: tick.price,
          timestamp: candleOpenTime,
          timeframeMs: tfMs,
        });
      }

      // Apply tick to current candle
      engine.currentCandle.applyTick(tick);

      // Emit live candle (throttled)
      this._emitLiveThrottled(sym, tf, engine.currentCandle);
    }
  }

  /**
   * Register a symbol + timeframe for candle building.
   * Must be called before ticks can be processed.
   * @param {string} symbol
   * @param {string} timeframe - key from TIMEFRAMES ('1m', '5m', etc.)
   */
  registerEngine(symbol, timeframe) {
    const sym = symbol.toUpperCase();
    if (!TIMEFRAMES[timeframe]) throw new Error(`CandleEngine: unknown timeframe ${timeframe}`);

    if (!this._engines.has(sym)) {
      this._engines.set(sym, new Map());
    }

    const tfEngines = this._engines.get(sym);
    if (tfEngines.has(timeframe)) return; // already registered

    tfEngines.set(timeframe, {
      currentCandle: null,
      closedCandles: [],
    });
  }

  /**
   * Unregister a symbol + timeframe. Cleans up all state and listeners.
   */
  unregisterEngine(symbol, timeframe) {
    const sym = symbol.toUpperCase();
    const tfEngines = this._engines.get(sym);
    if (!tfEngines) return;

    tfEngines.delete(timeframe);
    if (tfEngines.size === 0) {
      this._engines.delete(sym);
    }

    const key = `${sym}:${timeframe}`;
    this._closedListeners.delete(key);
    this._liveListeners.delete(key);
  }

  /**
   * Unregister all engines for a symbol.
   */
  unregisterSymbol(symbol) {
    const sym = symbol.toUpperCase();
    const tfEngines = this._engines.get(sym);
    if (!tfEngines) return;

    for (const tf of tfEngines.keys()) {
      this.unregisterEngine(sym, tf);
    }
  }

  /**
   * Listen for closed candles on a specific symbol + timeframe.
   * @param {string} symbol
   * @param {string} timeframe
   * @param {Function} callback - receives frozen Candle object (isClosed=true)
   * @returns {Function} unsubscribe
   */
  onClosedCandle(symbol, timeframe, callback) {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    if (!this._closedListeners.has(key)) {
      this._closedListeners.set(key, new Set());
    }
    this._closedListeners.get(key).add(callback);

    return () => {
      const set = this._closedListeners.get(key);
      if (set) {
        set.delete(callback);
        if (set.size === 0) this._closedListeners.delete(key);
      }
    };
  }

  /**
   * Listen for ALL closed candles across all symbols/timeframes.
   * Used by AI engine.
   * @param {Function} callback - receives frozen Candle object
   * @returns {Function} unsubscribe
   */
  onAnyClosedCandle(callback) {
    this._globalClosedListeners.add(callback);
    return () => {
      this._globalClosedListeners.delete(callback);
    };
  }

  /**
   * Listen for live (in-progress) candle updates. Throttled at 100ms.
   * @param {string} symbol
   * @param {string} timeframe
   * @param {Function} callback - receives frozen Candle snapshot (isClosed=false)
   * @returns {Function} unsubscribe
   */
  onLiveCandle(symbol, timeframe, callback) {
    const key = `${symbol.toUpperCase()}:${timeframe}`;
    if (!this._liveListeners.has(key)) {
      this._liveListeners.set(key, { callbacks: new Set(), lastEmit: 0 });
    }
    this._liveListeners.get(key).callbacks.add(callback);

    return () => {
      const entry = this._liveListeners.get(key);
      if (entry) {
        entry.callbacks.delete(callback);
        if (entry.callbacks.size === 0) this._liveListeners.delete(key);
      }
    };
  }

  /**
   * Get historical closed candles for a symbol + timeframe.
   * @returns {Object[]} array of frozen Candle objects
   */
  getClosedCandles(symbol, timeframe) {
    const sym = symbol.toUpperCase();
    const tfEngines = this._engines.get(sym);
    if (!tfEngines) return [];

    const engine = tfEngines.get(timeframe);
    if (!engine) return [];

    return [...engine.closedCandles];
  }

  /**
   * Get current live candle (or null).
   */
  getCurrentCandle(symbol, timeframe) {
    const sym = symbol.toUpperCase();
    const tfEngines = this._engines.get(sym);
    if (!tfEngines) return null;

    const engine = tfEngines.get(timeframe);
    if (!engine || !engine.currentCandle) return null;

    return engine.currentCandle.freeze();
  }

  /**
   * Seed historical candles (e.g. from REST API on startup).
   * @param {string} symbol
   * @param {string} timeframe
   * @param {Object[]} candles - array of { open, high, low, close, volume, timestamp }
   */
  seedCandles(symbol, timeframe, candles) {
    const sym = symbol.toUpperCase();
    this.registerEngine(sym, timeframe);
    const engine = this._engines.get(sym).get(timeframe);
    const tfMs = TIMEFRAMES[timeframe];

    engine.closedCandles = candles.map(c => createCandle({
      symbol: sym,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume || 0,
      timestamp: c.timestamp,
      timeframeMs: tfMs,
      isClosed: true,
    }));
  }

  /**
   * Destroy all engines and listeners.
   */
  destroy() {
    this._engines.clear();
    this._closedListeners.clear();
    this._liveListeners.clear();
    this._globalClosedListeners.clear();
  }

  // ─── INTERNAL ────────────────────────────────────────────────────────────

  _closeCandle(symbol, timeframe, engine) {
    if (!engine.currentCandle) return;

    engine.currentCandle.isClosed = true;
    const frozen = engine.currentCandle.freeze();
    engine.closedCandles.push(frozen);

    // Cap history at 500 candles per engine to prevent memory leak
    if (engine.closedCandles.length > 500) {
      engine.closedCandles = engine.closedCandles.slice(-500);
    }

    // Emit to symbol-specific closed listeners
    const key = `${symbol}:${timeframe}`;
    const listeners = this._closedListeners.get(key);
    if (listeners) {
      for (const cb of listeners) {
        try { cb(frozen); } catch (err) {
          console.error(`[CandleEngine] Closed candle listener error:`, err.message);
        }
      }
    }

    // Emit to global closed listeners
    for (const cb of this._globalClosedListeners) {
      try { cb(frozen); } catch (err) {
        console.error(`[CandleEngine] Global closed listener error:`, err.message);
      }
    }

    engine.currentCandle = null;
  }

  _fillGaps(symbol, timeframe, engine, currentOpenTime, tfMs) {
    const lastClosed = engine.closedCandles[engine.closedCandles.length - 1];
    if (!lastClosed) return;

    const nextExpected = lastClosed.timestamp + tfMs;
    if (nextExpected >= currentOpenTime) return; // no gap

    // Fill each missing candle with the last close price
    let gapTime = nextExpected;
    while (gapTime < currentOpenTime) {
      const gapCandle = createCandle({
        symbol,
        open: lastClosed.close,
        high: lastClosed.close,
        low: lastClosed.close,
        close: lastClosed.close,
        volume: 0,
        timestamp: gapTime,
        timeframeMs: tfMs,
        isClosed: true,
      });

      engine.closedCandles.push(gapCandle);

      // Emit gap candle
      const key = `${symbol}:${timeframe}`;
      const listeners = this._closedListeners.get(key);
      if (listeners) {
        for (const cb of listeners) {
          try { cb(gapCandle); } catch (_) { /* ignore */ }
        }
      }
      for (const cb of this._globalClosedListeners) {
        try { cb(gapCandle); } catch (_) { /* ignore */ }
      }

      gapTime += tfMs;
    }
  }

  _emitLiveThrottled(symbol, timeframe, mutableCandle) {
    const key = `${symbol}:${timeframe}`;
    const entry = this._liveListeners.get(key);
    if (!entry || entry.callbacks.size === 0) return;

    const now = Date.now();
    if (now - entry.lastEmit < LIVE_THROTTLE_MS) return;

    entry.lastEmit = now;
    const snapshot = mutableCandle.freeze();

    for (const cb of entry.callbacks) {
      try { cb(snapshot); } catch (err) {
        console.error(`[CandleEngine] Live candle listener error:`, err.message);
      }
    }
  }
}

// Singleton
let _instance = null;
export function getCandleEngine() {
  if (!_instance) {
    _instance = new CandleEngine();
  }
  return _instance;
}
