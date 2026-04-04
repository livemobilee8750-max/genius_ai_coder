/**
 * market_data_service.js — Single global tick stream with multi-symbol routing.
 *
 * Responsibilities:
 * - Owns the WebSocketService connection
 * - Routes ticks to per-symbol listeners
 * - Provides a global tick stream for cross-cutting concerns (trailing SL, etc.)
 * - Manages subscribe/unsubscribe lifecycle
 * - Prevents duplicate engines or subscriptions
 * - Zero memory leaks: all listeners tracked and removable
 */

import { getWebSocketService } from './websocket_service.js';
import { createTick } from './models.js';

class MarketDataService {
  constructor() {
    this._ws = getWebSocketService();
    this._symbolListeners = new Map();   // symbol → Set<callback>
    this._globalListeners = new Set();   // callbacks that receive ALL ticks
    this._statusListeners = new Set();   // connection status listeners
    this._latestPrices = new Map();      // symbol → { price, timestamp }
    this._isStarted = false;
  }

  // ─── LIFECYCLE ───────────────────────────────────────────────────────────

  /**
   * Start the market data service by connecting to WebSocket.
   * @param {string} url - WebSocket endpoint URL
   * @param {Object} [options]
   * @param {Function} [options.messageParser] - custom message parser
   */
  start(url, options = {}) {
    if (this._isStarted) return;
    this._isStarted = true;

    this._ws.connect(url, {
      onTick: (rawTick) => this._handleTick(rawTick),
      onStatusChange: (status) => this._handleStatusChange(status),
      messageParser: options.messageParser || undefined,
    });
  }

  /**
   * Stop the service and clean up everything.
   */
  stop() {
    this._isStarted = false;
    this._ws.destroy();
    this._symbolListeners.clear();
    this._globalListeners.clear();
    this._statusListeners.clear();
    this._latestPrices.clear();
  }

  /**
   * Whether the WebSocket is connected.
   */
  get isConnected() {
    return this._ws.isConnected;
  }

  // ─── SUBSCRIPTIONS ──────────────────────────────────────────────────────

  /**
   * Subscribe to ticks for a specific symbol.
   * @param {string} symbol
   * @param {Function} callback - receives Tick object
   * @returns {Function} unsubscribe function (call to remove listener)
   */
  subscribe(symbol, callback) {
    const sym = symbol.toUpperCase();

    if (!this._symbolListeners.has(sym)) {
      this._symbolListeners.set(sym, new Set());
      this._ws.subscribe(sym); // subscribe on WS only once per symbol
    }

    this._symbolListeners.get(sym).add(callback);

    // Return unsubscribe function
    return () => {
      this.unsubscribe(sym, callback);
    };
  }

  /**
   * Unsubscribe a specific callback from a symbol.
   * If no more listeners for symbol, unsubscribe from WS too.
   */
  unsubscribe(symbol, callback) {
    const sym = symbol.toUpperCase();
    const listeners = this._symbolListeners.get(sym);
    if (!listeners) return;

    listeners.delete(callback);

    if (listeners.size === 0) {
      this._symbolListeners.delete(sym);
      this._ws.unsubscribe(sym);
      this._latestPrices.delete(sym);
    }
  }

  /**
   * Subscribe to ALL ticks (global stream).
   * Used by trailing SL, portfolio P&L, etc.
   * @param {Function} callback - receives Tick object
   * @returns {Function} unsubscribe function
   */
  subscribeGlobal(callback) {
    this._globalListeners.add(callback);
    return () => {
      this._globalListeners.delete(callback);
    };
  }

  /**
   * Subscribe to connection status changes.
   * @param {Function} callback - receives 'connected'|'disconnected'|'reconnecting'
   * @returns {Function} unsubscribe function
   */
  onStatusChange(callback) {
    this._statusListeners.add(callback);
    return () => {
      this._statusListeners.delete(callback);
    };
  }

  // ─── SWITCHING ───────────────────────────────────────────────────────────

  /**
   * Switch focus to new symbols. Unsubscribes symbols with no listeners.
   * Does NOT remove global listeners.
   * @param {string[]} symbols
   * @param {Function} callback - listener for these symbols
   * @returns {Function} cleanup function
   */
  switchTo(symbols, callback) {
    const newSyms = symbols.map(s => s.toUpperCase());

    // Clean up existing symbol subscriptions for this callback
    for (const [sym, listeners] of this._symbolListeners) {
      if (!newSyms.includes(sym)) {
        listeners.delete(callback);
        if (listeners.size === 0) {
          this._symbolListeners.delete(sym);
          this._ws.unsubscribe(sym);
        }
      }
    }

    // Subscribe to new symbols
    const unsubs = newSyms.map(sym => this.subscribe(sym, callback));

    return () => {
      unsubs.forEach(fn => fn());
    };
  }

  // ─── QUERY ───────────────────────────────────────────────────────────────

  /**
   * Get latest known price for a symbol.
   * @returns {{ price: number, timestamp: number } | null}
   */
  getLatestPrice(symbol) {
    return this._latestPrices.get(symbol.toUpperCase()) || null;
  }

  /**
   * Get all latest prices.
   * @returns {Map<string, { price: number, timestamp: number }>}
   */
  getAllLatestPrices() {
    return new Map(this._latestPrices);
  }

  /**
   * Get all currently subscribed symbols.
   */
  getSubscribedSymbols() {
    return [...this._symbolListeners.keys()];
  }

  // ─── INTERNAL ────────────────────────────────────────────────────────────

  _handleTick(rawTick) {
    const tick = createTick(rawTick);
    const sym = tick.symbol;

    // Update latest price cache
    this._latestPrices.set(sym, { price: tick.price, timestamp: tick.timestamp });

    // Deliver to symbol-specific listeners
    const listeners = this._symbolListeners.get(sym);
    if (listeners) {
      for (const cb of listeners) {
        try {
          cb(tick);
        } catch (err) {
          console.error(`[MDS] Symbol listener error (${sym}):`, err.message);
        }
      }
    }

    // Deliver to global listeners
    for (const cb of this._globalListeners) {
      try {
        cb(tick);
      } catch (err) {
        console.error('[MDS] Global listener error:', err.message);
      }
    }
  }

  _handleStatusChange(status) {
    for (const cb of this._statusListeners) {
      try {
        cb(status);
      } catch (_) { /* ignore */ }
    }
  }
}

// Singleton
let _instance = null;
export function getMarketDataService() {
  if (!_instance) {
    _instance = new MarketDataService();
  }
  return _instance;
}
