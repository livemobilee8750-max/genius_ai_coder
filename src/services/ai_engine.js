/**
 * ai_engine.js — Technical analysis engine for signal generation.
 *
 * ONLY operates on CLOSED candles. Never uses live/in-progress candles.
 *
 * Indicators:
 * - RSI(14) — Relative Strength Index
 * - EMA(9) and EMA(21) — Exponential Moving Averages for trend
 * - Breakout detection — volume + price range expansion
 *
 * Signal spam prevention:
 * - Cooldown period between signals for same symbol
 * - Minimum confidence threshold
 * - Signal deduplication (no repeat same action within cooldown)
 */

import { createSignal, roundPrice } from './models.js';

const RSI_PERIOD = 14;
const EMA_SHORT = 9;
const EMA_LONG = 21;
const SIGNAL_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes between signals per symbol
const MIN_CONFIDENCE = 0.55;
const MIN_CANDLES_REQUIRED = Math.max(RSI_PERIOD, EMA_LONG) + 2; // need enough history

export class AIEngine {
  constructor() {
    this._signalListeners = new Set();
    this._lastSignals = new Map(); // symbol → { action, timestamp }
    this._isEnabled = true;
  }

  // ─── PUBLIC API ──────────────────────────────────────────────────────────

  /**
   * Analyze a closed candle in context of history. Called by app_initializer
   * when a candle closes.
   *
   * @param {Object} closedCandle - the newly closed candle
   * @param {Object[]} history - all closed candles for this symbol+timeframe (oldest first)
   * @returns {Object|null} Signal or null
   */
  analyze(closedCandle, history) {
    if (!this._isEnabled) return null;
    if (!closedCandle || !closedCandle.isClosed) return null;
    if (!history || history.length < MIN_CANDLES_REQUIRED) return null;

    const sym = closedCandle.symbol;
    const closes = history.map(c => c.close);
    const volumes = history.map(c => c.volume);
    const highs = history.map(c => c.high);
    const lows = history.map(c => c.low);

    // Calculate indicators
    const rsi = this._calculateRSI(closes, RSI_PERIOD);
    const ema9 = this._calculateEMA(closes, EMA_SHORT);
    const ema21 = this._calculateEMA(closes, EMA_LONG);
    const breakout = this._detectBreakout(closes, highs, lows, volumes);

    if (rsi === null || ema9 === null || ema21 === null) return null;

    // Generate signal
    const signal = this._generateSignal(sym, closedCandle, { rsi, ema9, ema21, breakout });

    if (!signal) return null;

    // Check cooldown and spam prevention
    if (this._isSpam(sym, signal.action)) return null;

    // Record this signal
    this._lastSignals.set(sym, { action: signal.action, timestamp: signal.timestamp });

    // Emit to listeners
    this._emitSignal(signal);

    return signal;
  }

  /**
   * Listen for new signals.
   * @param {Function} callback - receives Signal object
   * @returns {Function} unsubscribe
   */
  onSignal(callback) {
    this._signalListeners.add(callback);
    return () => {
      this._signalListeners.delete(callback);
    };
  }

  /**
   * Enable or disable the AI engine.
   */
  setEnabled(enabled) {
    this._isEnabled = enabled;
  }

  /**
   * Get the last signal for a symbol.
   */
  getLastSignal(symbol) {
    return this._lastSignals.get(symbol.toUpperCase()) || null;
  }

  /**
   * Reset cooldowns (e.g. after symbol switch).
   */
  resetCooldowns() {
    this._lastSignals.clear();
  }

  /**
   * Destroy and clean up.
   */
  destroy() {
    this._signalListeners.clear();
    this._lastSignals.clear();
  }

  // ─── INDICATORS ──────────────────────────────────────────────────────────

  /**
   * RSI(period) — Wilder's smoothing method.
   * @param {number[]} closes - close prices, oldest first
   * @param {number} period
   * @returns {number|null} RSI value 0-100, or null if insufficient data
   */
  _calculateRSI(closes, period) {
    if (closes.length < period + 1) return null;

    let avgGain = 0;
    let avgLoss = 0;

    // Initial average gain/loss over first `period` changes
    for (let i = 1; i <= period; i++) {
      const change = closes[i] - closes[i - 1];
      if (change > 0) avgGain += change;
      else avgLoss += Math.abs(change);
    }

    avgGain /= period;
    avgLoss /= period;

    // Wilder's smoothing for remaining periods
    for (let i = period + 1; i < closes.length; i++) {
      const change = closes[i] - closes[i - 1];
      if (change > 0) {
        avgGain = (avgGain * (period - 1) + change) / period;
        avgLoss = (avgLoss * (period - 1)) / period;
      } else {
        avgGain = (avgGain * (period - 1)) / period;
        avgLoss = (avgLoss * (period - 1) + Math.abs(change)) / period;
      }
    }

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return roundPrice(100 - (100 / (1 + rs)));
  }

  /**
   * EMA(period) — Exponential Moving Average.
   * Returns the latest EMA value.
   * @param {number[]} closes
   * @param {number} period
   * @returns {number|null}
   */
  _calculateEMA(closes, period) {
    if (closes.length < period) return null;

    const multiplier = 2 / (period + 1);

    // SMA for initial seed
    let ema = 0;
    for (let i = 0; i < period; i++) {
      ema += closes[i];
    }
    ema /= period;

    // EMA calculation
    for (let i = period; i < closes.length; i++) {
      ema = (closes[i] - ema) * multiplier + ema;
    }

    return roundPrice(ema);
  }

  /**
   * Breakout detection — identifies unusual volume + range expansion.
   * @returns {{ isBreakout: boolean, direction: 'UP'|'DOWN'|null, strength: number }}
   */
  _detectBreakout(closes, highs, lows, volumes) {
    const lookback = 20;
    if (closes.length < lookback) {
      return { isBreakout: false, direction: null, strength: 0 };
    }

    const recentIdx = closes.length - 1;
    const recentClose = closes[recentIdx];
    const recentVolume = volumes[recentIdx];
    const recentRange = highs[recentIdx] - lows[recentIdx];

    // Calculate average volume and range over lookback
    let avgVolume = 0;
    let avgRange = 0;
    let highest = -Infinity;
    let lowest = Infinity;

    for (let i = recentIdx - lookback; i < recentIdx; i++) {
      avgVolume += volumes[i];
      avgRange += highs[i] - lows[i];
      if (highs[i] > highest) highest = highs[i];
      if (lows[i] < lowest) lowest = lows[i];
    }

    avgVolume /= lookback;
    avgRange /= lookback;

    // Breakout conditions:
    // 1. Volume > 1.5x average
    // 2. Range > 1.3x average OR price breaks above/below range
    const volumeExpansion = avgVolume > 0 ? recentVolume / avgVolume : 0;
    const rangeExpansion = avgRange > 0 ? recentRange / avgRange : 0;
    const priceBreakHigh = recentClose > highest;
    const priceBreakLow = recentClose < lowest;

    const isBreakout = volumeExpansion > 1.5 && (rangeExpansion > 1.3 || priceBreakHigh || priceBreakLow);
    let direction = null;
    let strength = 0;

    if (isBreakout) {
      direction = recentClose > closes[recentIdx - 1] ? 'UP' : 'DOWN';
      strength = Math.min(1, (volumeExpansion - 1) * 0.3 + (rangeExpansion - 1) * 0.3);
    }

    return { isBreakout, direction, strength };
  }

  // ─── SIGNAL GENERATION ───────────────────────────────────────────────────

  _generateSignal(symbol, candle, indicators) {
    const { rsi, ema9, ema21, breakout } = indicators;
    let action = 'HOLD';
    let confidence = 0;
    const reasons = [];

    // ── BUY CONDITIONS ──

    // RSI oversold
    if (rsi < 30) {
      confidence += 0.25;
      reasons.push(`RSI oversold (${rsi})`);
    } else if (rsi < 40) {
      confidence += 0.1;
      reasons.push(`RSI approaching oversold (${rsi})`);
    }

    // EMA bullish crossover (short above long)
    if (ema9 > ema21) {
      confidence += 0.2;
      reasons.push(`EMA9 (${ema9}) > EMA21 (${ema21}) — bullish trend`);
    }

    // Bullish breakout
    if (breakout.isBreakout && breakout.direction === 'UP') {
      confidence += 0.25 + breakout.strength * 0.1;
      reasons.push('Bullish breakout detected');
    }

    // Price above both EMAs (trend confirmation)
    if (candle.close > ema9 && candle.close > ema21) {
      confidence += 0.1;
      reasons.push('Price above both EMAs');
    }

    if (confidence >= MIN_CONFIDENCE) {
      action = 'BUY';
    }

    // ── SELL CONDITIONS (override if stronger) ──

    let sellConfidence = 0;
    const sellReasons = [];

    // RSI overbought
    if (rsi > 70) {
      sellConfidence += 0.25;
      sellReasons.push(`RSI overbought (${rsi})`);
    } else if (rsi > 60) {
      sellConfidence += 0.1;
      sellReasons.push(`RSI approaching overbought (${rsi})`);
    }

    // EMA bearish (short below long)
    if (ema9 < ema21) {
      sellConfidence += 0.2;
      sellReasons.push(`EMA9 (${ema9}) < EMA21 (${ema21}) — bearish trend`);
    }

    // Bearish breakout
    if (breakout.isBreakout && breakout.direction === 'DOWN') {
      sellConfidence += 0.25 + breakout.strength * 0.1;
      sellReasons.push('Bearish breakout detected');
    }

    // Price below both EMAs
    if (candle.close < ema9 && candle.close < ema21) {
      sellConfidence += 0.1;
      sellReasons.push('Price below both EMAs');
    }

    if (sellConfidence > confidence && sellConfidence >= MIN_CONFIDENCE) {
      action = 'SELL';
      confidence = sellConfidence;
      reasons.length = 0;
      reasons.push(...sellReasons);
    }

    // Not strong enough for any action
    if (action === 'HOLD') return null;

    return createSignal({
      symbol,
      action,
      confidence: Math.min(confidence, 1),
      reason: reasons.join('; '),
      price: candle.close,
      timestamp: Date.now(),
      indicators: {
        rsi,
        ema9,
        ema21,
        breakout: breakout.isBreakout ? breakout.direction : 'NONE',
      },
    });
  }

  // ─── SPAM PREVENTION ─────────────────────────────────────────────────────

  _isSpam(symbol, action) {
    const last = this._lastSignals.get(symbol);
    if (!last) return false;

    // Same action within cooldown = spam
    if (last.action === action && (Date.now() - last.timestamp) < SIGNAL_COOLDOWN_MS) {
      return true;
    }

    return false;
  }

  // ─── EMIT ────────────────────────────────────────────────────────────────

  _emitSignal(signal) {
    for (const cb of this._signalListeners) {
      try {
        cb(signal);
      } catch (err) {
        console.error('[AIEngine] Signal listener error:', err.message);
      }
    }
  }
}

// Singleton
let _instance = null;
export function getAIEngine() {
  if (!_instance) {
    _instance = new AIEngine();
  }
  return _instance;
}
