/**
 * websocket_service.js — Production WebSocket with auto-reconnect,
 * heartbeat detection, subscription restore, and tick buffering.
 *
 * Single connection, multi-symbol support.
 * Emits parsed ticks via callback — no duplicate ticks, no out-of-order.
 */

const RECONNECT_DELAY_MS = 3000;
const HEARTBEAT_INTERVAL_MS = 15000;
const HEARTBEAT_TIMEOUT_MS = 30000;
const MAX_RECONNECT_ATTEMPTS = 50;
const BUFFER_FLUSH_INTERVAL_MS = 50;

export class WebSocketService {
  constructor() {
    this._ws = null;
    this._url = null;
    this._subscriptions = new Set();       // active symbol subscriptions
    this._onTickCallback = null;           // single callback for all ticks
    this._onStatusChange = null;           // connection status callback
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._heartbeatTimer = null;
    this._heartbeatTimeoutTimer = null;
    this._isDestroyed = false;
    this._isConnected = false;
    this._lastSequenceBySymbol = new Map(); // symbol → last sequenceId
    this._tickBuffer = [];                  // buffer ticks during micro-gaps
    this._flushTimer = null;
    this._messageParser = null;             // pluggable parser for different WS APIs
  }

  // ─── PUBLIC API ──────────────────────────────────────────────────────────

  /**
   * Connect to WebSocket server.
   * @param {string} url - WebSocket URL
   * @param {Object} options
   * @param {Function} options.onTick - callback({symbol, price, volume, timestamp, sequenceId})
   * @param {Function} [options.onStatusChange] - callback('connected'|'disconnected'|'reconnecting')
   * @param {Function} [options.messageParser] - custom parser: (rawMessage) => [tickObj, ...] | null
   */
  connect(url, { onTick, onStatusChange = null, messageParser = null } = {}) {
    if (!url) throw new Error('WebSocketService: URL required');
    if (!onTick) throw new Error('WebSocketService: onTick callback required');

    this._url = url;
    this._onTickCallback = onTick;
    this._onStatusChange = onStatusChange;
    this._messageParser = messageParser || this._defaultParser;
    this._isDestroyed = false;
    this._reconnectAttempts = 0;

    this._createConnection();
  }

  /**
   * Subscribe to a symbol. Safe to call before connection is established.
   * Subscriptions are restored automatically on reconnect.
   */
  subscribe(symbol) {
    if (!symbol) return;
    const sym = symbol.toUpperCase();
    if (this._subscriptions.has(sym)) return; // no duplicate subscriptions
    this._subscriptions.add(sym);
    this._sendSubscribe(sym);
  }

  /**
   * Unsubscribe from a symbol. Cleans up sequence tracking.
   */
  unsubscribe(symbol) {
    if (!symbol) return;
    const sym = symbol.toUpperCase();
    this._subscriptions.delete(sym);
    this._lastSequenceBySymbol.delete(sym);
    this._sendUnsubscribe(sym);
  }

  /**
   * Unsubscribe all and resubscribe to a new set.
   * Used during symbol switching.
   */
  switchSymbols(newSymbols) {
    const newSet = new Set(newSymbols.map(s => s.toUpperCase()));

    // Unsub symbols no longer needed
    for (const sym of this._subscriptions) {
      if (!newSet.has(sym)) {
        this.unsubscribe(sym);
      }
    }

    // Sub new symbols
    for (const sym of newSet) {
      this.subscribe(sym);
    }
  }

  /**
   * Get current connection status.
   */
  get isConnected() {
    return this._isConnected;
  }

  /**
   * Get set of currently subscribed symbols.
   */
  get subscriptions() {
    return new Set(this._subscriptions);
  }

  /**
   * Destroy the service. No reconnection after this.
   */
  destroy() {
    this._isDestroyed = true;
    this._clearTimers();
    this._subscriptions.clear();
    this._lastSequenceBySymbol.clear();
    this._tickBuffer = [];

    if (this._ws) {
      this._ws.onclose = null; // prevent reconnect trigger
      this._ws.close();
      this._ws = null;
    }

    this._setConnected(false);
  }

  // ─── INTERNAL ────────────────────────────────────────────────────────────

  _createConnection() {
    if (this._isDestroyed) return;

    try {
      this._ws = new WebSocket(this._url);
    } catch (err) {
      console.error('[WS] Failed to create WebSocket:', err.message);
      this._scheduleReconnect();
      return;
    }

    this._ws.onopen = () => {
      console.log('[WS] Connected');
      this._reconnectAttempts = 0;
      this._setConnected(true);
      this._startHeartbeat();
      this._restoreSubscriptions();
      this._startBufferFlush();
    };

    this._ws.onmessage = (event) => {
      this._resetHeartbeatTimeout();

      // Handle heartbeat/pong messages
      if (event.data === 'pong' || event.data === '{}') return;

      try {
        const ticks = this._messageParser(event.data);
        if (!ticks || ticks.length === 0) return;

        for (const tick of ticks) {
          if (this._isDuplicateOrOutOfOrder(tick)) continue;
          if (!this._subscriptions.has(tick.symbol.toUpperCase())) continue;
          this._tickBuffer.push(tick);
        }
      } catch (err) {
        console.warn('[WS] Parse error:', err.message);
      }
    };

    this._ws.onerror = (err) => {
      console.error('[WS] Error:', err.message || 'unknown');
    };

    this._ws.onclose = (event) => {
      console.log('[WS] Disconnected:', event.code, event.reason);
      this._setConnected(false);
      this._clearTimers();
      this._scheduleReconnect();
    };
  }

  _scheduleReconnect() {
    if (this._isDestroyed) return;
    if (this._reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error('[WS] Max reconnect attempts reached');
      return;
    }

    this._reconnectAttempts++;
    const delay = RECONNECT_DELAY_MS * Math.min(this._reconnectAttempts, 5);
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this._reconnectAttempts})`);

    this._emitStatus('reconnecting');

    this._reconnectTimer = setTimeout(() => {
      this._createConnection();
    }, delay);
  }

  _restoreSubscriptions() {
    for (const sym of this._subscriptions) {
      this._sendSubscribe(sym);
    }
  }

  _sendSubscribe(symbol) {
    this._send(JSON.stringify({ action: 'subscribe', symbol }));
  }

  _sendUnsubscribe(symbol) {
    this._send(JSON.stringify({ action: 'unsubscribe', symbol }));
  }

  _send(data) {
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._ws.send(data);
    }
  }

  // ─── HEARTBEAT ───────────────────────────────────────────────────────────

  _startHeartbeat() {
    this._clearHeartbeat();
    this._heartbeatTimer = setInterval(() => {
      this._send('ping');
    }, HEARTBEAT_INTERVAL_MS);
    this._resetHeartbeatTimeout();
  }

  _resetHeartbeatTimeout() {
    clearTimeout(this._heartbeatTimeoutTimer);
    this._heartbeatTimeoutTimer = setTimeout(() => {
      console.warn('[WS] Heartbeat timeout — forcing reconnect');
      if (this._ws) {
        this._ws.close();
      }
    }, HEARTBEAT_TIMEOUT_MS);
  }

  _clearHeartbeat() {
    clearInterval(this._heartbeatTimer);
    clearTimeout(this._heartbeatTimeoutTimer);
  }

  // ─── TICK DEDUP & ORDERING ───────────────────────────────────────────────

  _isDuplicateOrOutOfOrder(tick) {
    if (!tick.sequenceId) return false; // no sequence tracking available

    const sym = tick.symbol.toUpperCase();
    const lastSeq = this._lastSequenceBySymbol.get(sym) || 0;

    if (tick.sequenceId <= lastSeq) return true; // duplicate or out-of-order

    this._lastSequenceBySymbol.set(sym, tick.sequenceId);
    return false;
  }

  // ─── TICK BUFFER ─────────────────────────────────────────────────────────

  _startBufferFlush() {
    this._stopBufferFlush();
    this._flushTimer = setInterval(() => {
      this._flushBuffer();
    }, BUFFER_FLUSH_INTERVAL_MS);
  }

  _stopBufferFlush() {
    clearInterval(this._flushTimer);
  }

  _flushBuffer() {
    if (this._tickBuffer.length === 0) return;

    const batch = this._tickBuffer.splice(0);
    for (const tick of batch) {
      try {
        this._onTickCallback(tick);
      } catch (err) {
        console.error('[WS] Tick callback error:', err.message);
      }
    }
  }

  // ─── DEFAULT PARSER ──────────────────────────────────────────────────────

  /**
   * Default parser handles common JSON formats:
   * Single: { symbol, price, volume, timestamp, sequenceId }
   * Batch: [{ symbol, price, ... }, ...]
   * Wrapped: { type: 'tick', data: { ... } }
   */
  _defaultParser(raw) {
    const data = JSON.parse(raw);

    if (Array.isArray(data)) {
      return data.filter(d => d.symbol && d.price != null).map(d => ({
        symbol: d.symbol.toUpperCase(),
        price: Number(d.price),
        volume: Number(d.volume || 0),
        timestamp: Number(d.timestamp || Date.now()),
        sequenceId: Number(d.sequenceId || 0),
      }));
    }

    if (data.type === 'tick' && data.data) {
      const d = data.data;
      return [{
        symbol: d.symbol.toUpperCase(),
        price: Number(d.price),
        volume: Number(d.volume || 0),
        timestamp: Number(d.timestamp || Date.now()),
        sequenceId: Number(d.sequenceId || 0),
      }];
    }

    if (data.symbol && data.price != null) {
      return [{
        symbol: data.symbol.toUpperCase(),
        price: Number(data.price),
        volume: Number(data.volume || 0),
        timestamp: Number(data.timestamp || Date.now()),
        sequenceId: Number(data.sequenceId || 0),
      }];
    }

    return null;
  }

  // ─── UTILS ───────────────────────────────────────────────────────────────

  _setConnected(connected) {
    this._isConnected = connected;
    this._emitStatus(connected ? 'connected' : 'disconnected');
  }

  _emitStatus(status) {
    if (this._onStatusChange) {
      try {
        this._onStatusChange(status);
      } catch (_) { /* ignore */ }
    }
  }

  _clearTimers() {
    clearTimeout(this._reconnectTimer);
    this._clearHeartbeat();
    this._stopBufferFlush();
  }
}

// Singleton instance
let _instance = null;
export function getWebSocketService() {
  if (!_instance) {
    _instance = new WebSocketService();
  }
  return _instance;
}
