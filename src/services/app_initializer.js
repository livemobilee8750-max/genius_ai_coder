/**
 * app_initializer.js — SINGLE SOURCE OF TRUTH for the data pipeline.
 *
 * Orchestrates:
 *   Tick → Price update (StockProvider)
 *   Tick → Candle formation (CandleEngine)
 *   Tick → Trailing SL check (OrderService)
 *   Tick → Limit order matching (OrderService)
 *   Closed Candle → AI analysis (AIEngine)
 *   AI Signal → StockProvider
 *   Order/Position changes → StockProvider
 *
 * Handles:
 *   - Clean symbol switching (cancel old streams, no duplicates)
 *   - Service lifecycle (start/stop/destroy)
 *   - Single subscription management
 */

import { getMarketDataService } from './market_data_service.js';
import { getCandleEngine } from './candle_engine.js';
import { getAIEngine } from './ai_engine.js';
import { getOrderService } from './order_service.js';
import { getStockProvider } from './stock_provider.js';
import { TIMEFRAMES } from './models.js';

const DEFAULT_TIMEFRAME = '1m';
const AI_TIMEFRAME = '5m'; // AI analyzes 5-minute candles
const AI_TIMEFRAME_MS = TIMEFRAMES[AI_TIMEFRAME]; // 300000ms

export class AppInitializer {
  constructor() {
    this._mds = getMarketDataService();
    this._candles = getCandleEngine();
    this._ai = getAIEngine();
    this._orders = getOrderService();
    this._provider = getStockProvider();

    this._activeSymbols = new Set();
    this._unsubscribers = [];         // cleanup functions for current subscriptions
    this._isRunning = false;

    // Global subscriptions (persist across symbol switches)
    this._globalUnsubs = [];
  }

  // ─── LIFECYCLE ───────────────────────────────────────────────────────────

  /**
   * Start the entire trading system.
   * @param {Object} config
   * @param {string} config.wsUrl - WebSocket endpoint URL
   * @param {number} config.balance - starting balance
   * @param {Object[]} [config.positions] - existing positions
   * @param {string[]} [config.symbols] - initial symbols to subscribe
   * @param {Function} [config.messageParser] - custom WS message parser
   */
  start(config) {
    if (this._isRunning) {
      console.warn('[AppInit] Already running');
      return;
    }

    this._isRunning = true;

    // Initialize order service
    this._orders.initialize(config.balance, config.positions || []);
    this._provider.updateBalance(this._orders.balance);

    // Sync existing positions to provider
    for (const pos of this._orders.getAllPositions()) {
      this._provider.updatePosition(pos);
    }

    // ── Wire global listeners (persist across symbol switches) ──

    // Connection status → provider
    this._globalUnsubs.push(
      this._mds.onStatusChange((status) => {
        this._provider.updateConnectionStatus(status);
      })
    );

    // Closed candle → AI analysis
    this._globalUnsubs.push(
      this._candles.onAnyClosedCandle((candle) => {
        if (candle.timeframeMs !== AI_TIMEFRAME_MS) return;

        const history = this._candles.getClosedCandles(candle.symbol, AI_TIMEFRAME);
        const signal = this._ai.analyze(candle, history);

        if (signal) {
          this._provider.updateSignal(signal);
        }
      })
    );

    // Order updates → provider
    this._globalUnsubs.push(
      this._orders.onOrderUpdate((order) => {
        this._provider.updateOrder(order);
        this._provider.updateBalance(this._orders.balance);
      })
    );

    // Position updates → provider
    this._globalUnsubs.push(
      this._orders.onPositionUpdate((position) => {
        this._provider.updatePosition(position);
      })
    );

    // Global tick handler for trailing SL and limit order matching
    this._globalUnsubs.push(
      this._mds.subscribeGlobal((tick) => {
        // Trailing stop-loss check (tick-level accuracy)
        const result = this._orders.processTickForTrailingStop(tick.symbol, tick.price);
        if (result.triggered) {
          // Auto-sell entire position at market
          const pos = result.position;
          console.log(`[AppInit] Trailing SL triggered for ${tick.symbol} at ₹${tick.price}`);
          this._orders.placeOrder({
            symbol: tick.symbol,
            side: 'SELL',
            type: 'MARKET',
            quantity: pos.quantity,
          }, tick.price);
        }

        // Limit order matching
        this._orders.checkPendingOrders(tick.symbol, tick.price);

        // Update unrealized P&L
        this._orders.updateUnrealizedPnl(tick.symbol, tick.price);
      })
    );

    // Start market data service (WebSocket connection)
    this._mds.start(config.wsUrl, {
      messageParser: config.messageParser,
    });

    // Subscribe initial symbols
    if (config.symbols && config.symbols.length > 0) {
      this.switchSymbols(config.symbols);
    }

    console.log('[AppInit] Trading system started');
  }

  /**
   * Switch to a new set of symbols.
   * Cancels old subscriptions, sets up new ones. No duplicates.
   */
  switchSymbols(symbols) {
    const newSyms = symbols.map(s => s.toUpperCase());

    // ── Clean up old symbol-specific subscriptions ──
    for (const unsub of this._unsubscribers) {
      try { unsub(); } catch (_) { /* ignore */ }
    }
    this._unsubscribers = [];

    // Unregister candle engines for symbols we're leaving
    for (const oldSym of this._activeSymbols) {
      if (!newSyms.includes(oldSym)) {
        this._candles.unregisterSymbol(oldSym);
        this._provider.clearSymbol(oldSym);
      }
    }

    this._activeSymbols = new Set(newSyms);

    // ── Set up new subscriptions ──
    for (const sym of newSyms) {
      // Register candle engines
      this._candles.registerEngine(sym, DEFAULT_TIMEFRAME);
      this._candles.registerEngine(sym, AI_TIMEFRAME);

      // Subscribe to market data and wire tick → candle + price
      const unsub = this._mds.subscribe(sym, (tick) => {
        // Tick → Price update
        this._provider.updatePrice(tick.symbol, tick.price, tick.timestamp);

        // Tick → Candle engine
        this._candles.processTick(tick);
      });
      this._unsubscribers.push(unsub);

      // Live candle → provider
      const unsubLive = this._candles.onLiveCandle(sym, DEFAULT_TIMEFRAME, (candle) => {
        this._provider.updateLiveCandle(sym, DEFAULT_TIMEFRAME, candle);
      });
      this._unsubscribers.push(unsubLive);

      // Closed candle → provider
      const unsubClosed = this._candles.onClosedCandle(sym, DEFAULT_TIMEFRAME, (candle) => {
        this._provider.appendClosedCandle(sym, DEFAULT_TIMEFRAME, candle);
      });
      this._unsubscribers.push(unsubClosed);

      // Also track AI timeframe closed candles for provider
      const unsubAIClosed = this._candles.onClosedCandle(sym, AI_TIMEFRAME, (candle) => {
        this._provider.appendClosedCandle(sym, AI_TIMEFRAME, candle);
      });
      this._unsubscribers.push(unsubAIClosed);
    }

    console.log(`[AppInit] Switched to symbols: ${newSyms.join(', ')}`);
  }

  /**
   * Add a single symbol without disrupting existing subscriptions.
   */
  addSymbol(symbol) {
    const sym = symbol.toUpperCase();
    if (this._activeSymbols.has(sym)) return;

    this._activeSymbols.add(sym);
    this.switchSymbols([...this._activeSymbols]);
  }

  /**
   * Remove a single symbol.
   */
  removeSymbol(symbol) {
    const sym = symbol.toUpperCase();
    if (!this._activeSymbols.has(sym)) return;

    this._activeSymbols.delete(sym);
    this._candles.unregisterSymbol(sym);
    this._provider.clearSymbol(sym);
    this.switchSymbols([...this._activeSymbols]);
  }

  // ─── SERVICE ACCESS ──────────────────────────────────────────────────────

  /**
   * Get service references for direct use (e.g. placing orders from UI).
   */
  getServices() {
    return {
      marketData: this._mds,
      candles: this._candles,
      ai: this._ai,
      orders: this._orders,
      provider: this._provider,
    };
  }

  /**
   * Place an order through the pipeline.
   * Convenience method that gets current market price automatically.
   */
  placeOrder(params) {
    const sym = params.symbol.toUpperCase();
    const priceData = this._provider.getPrice(sym);

    if (params.type === 'MARKET') {
      if (!priceData) {
        return { success: false, error: `No market price available for ${sym}` };
      }
      return this._orders.placeOrder(params, priceData.price);
    }

    return this._orders.placeOrder(params);
  }

  /**
   * Activate trailing stop-loss.
   */
  activateTrailingStop(symbol, percent) {
    const sym = symbol.toUpperCase();
    const priceData = this._provider.getPrice(sym);
    if (!priceData) {
      return { success: false, error: `No price for ${sym}` };
    }
    return this._orders.activateTrailingStop(sym, percent, priceData.price);
  }

  // ─── SHUTDOWN ────────────────────────────────────────────────────────────

  /**
   * Stop everything cleanly.
   */
  stop() {
    if (!this._isRunning) return;
    this._isRunning = false;

    // Clean up symbol subscriptions
    for (const unsub of this._unsubscribers) {
      try { unsub(); } catch (_) { /* ignore */ }
    }
    this._unsubscribers = [];

    // Clean up global subscriptions
    for (const unsub of this._globalUnsubs) {
      try { unsub(); } catch (_) { /* ignore */ }
    }
    this._globalUnsubs = [];

    // Stop services
    this._mds.stop();
    this._candles.destroy();
    this._ai.destroy();
    this._orders.destroy();
    this._provider.destroy();

    this._activeSymbols.clear();

    console.log('[AppInit] Trading system stopped');
  }

  get isRunning() {
    return this._isRunning;
  }

  get activeSymbols() {
    return new Set(this._activeSymbols);
  }
}

// Singleton
let _instance = null;
export function getAppInitializer() {
  if (!_instance) {
    _instance = new AppInitializer();
  }
  return _instance;
}
