/**
 * Internal integration simulation — validates the entire data pipeline.
 * Run: node src/services/__tests__/integration_test.js
 */

import { createTick, createCandle, TIMEFRAMES, alignToTimeframe, roundPrice } from '../models.js';
import { CandleEngine } from '../candle_engine.js';
import { AIEngine } from '../ai_engine.js';
import { OrderService } from '../order_service.js';
import { StockProvider } from '../stock_provider.js';

let passed = 0;
let failed = 0;

function assert(condition, msg) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

// ─── TEST 1: Models ──────────────────────────────────────────────────────
console.log('TEST 1: Models');
{
  const tick = createTick({ symbol: 'RELIANCE', price: 2500.5, volume: 100, timestamp: 1700000000000, sequenceId: 1 });
  assert(tick.symbol === 'RELIANCE', 'tick symbol');
  assert(tick.price === 2500.5, 'tick price');
  assert(Object.isFrozen(tick), 'tick frozen');

  // 1700000030000 / 60000 = 28333333.83... → floor = 28333333 × 60000 = 1699999980000
  assert(alignToTimeframe(1700000030000, TIMEFRAMES['1m']) === 1699999980000, 'align to 1m');
  // Exact boundary: 1700000100000 is aligned to 5m
  const aligned5 = alignToTimeframe(1700000300000, TIMEFRAMES['5m']);
  assert(aligned5 % TIMEFRAMES['5m'] === 0, 'align to 5m boundary is divisible');
  // roundPrice uses banker's rounding in JS: Math.round(2500.555 * 100) = 250055
  assert(roundPrice(2500.556) === 2500.56, 'round price');
}

// ─── TEST 2: Candle Engine ───────────────────────────────────────────────
console.log('TEST 2: Candle Engine');
{
  const ce = new CandleEngine();
  ce.registerEngine('TEST', '1m');

  let closedCandles = [];
  ce.onClosedCandle('TEST', '1m', (c) => closedCandles.push(c));

  const baseTime = alignToTimeframe(Date.now(), TIMEFRAMES['1m']);

  // Send ticks within first candle
  ce.processTick({ symbol: 'TEST', price: 100, volume: 10, timestamp: baseTime });
  ce.processTick({ symbol: 'TEST', price: 105, volume: 20, timestamp: baseTime + 10000 });
  ce.processTick({ symbol: 'TEST', price: 98, volume: 15, timestamp: baseTime + 30000 });
  ce.processTick({ symbol: 'TEST', price: 102, volume: 5, timestamp: baseTime + 50000 });

  // No closed candle yet
  assert(closedCandles.length === 0, 'no closed candle within timeframe');

  const live = ce.getCurrentCandle('TEST', '1m');
  assert(live !== null, 'live candle exists');
  assert(live.open === 100, 'candle open = first tick');
  assert(live.high === 105, 'candle high');
  assert(live.low === 98, 'candle low');
  assert(live.close === 102, 'candle close = last tick');
  assert(live.volume === 50, 'candle volume sum');

  // Send tick in NEXT minute → closes first candle
  ce.processTick({ symbol: 'TEST', price: 103, volume: 10, timestamp: baseTime + 60000 });

  assert(closedCandles.length === 1, 'candle closed on new minute');
  assert(closedCandles[0].isClosed === true, 'candle isClosed flag');
  assert(closedCandles[0].open === 100, 'closed candle OHLC correct');

  ce.destroy();
}

// ─── TEST 3: Gap Filling ─────────────────────────────────────────────────
console.log('TEST 3: Gap Filling');
{
  const ce = new CandleEngine();
  ce.registerEngine('GAP', '1m');

  let closedCandles = [];
  ce.onClosedCandle('GAP', '1m', (c) => closedCandles.push(c));

  const base = alignToTimeframe(Date.now(), TIMEFRAMES['1m']);

  ce.processTick({ symbol: 'GAP', price: 100, volume: 10, timestamp: base });

  // Skip 3 minutes, then send tick
  ce.processTick({ symbol: 'GAP', price: 110, volume: 10, timestamp: base + 4 * 60000 });

  // Should have: 1 real close + 3 gap fills = 4 closed candles
  assert(closedCandles.length === 4, `gap fill: expected 4 closed, got ${closedCandles.length}`);
  assert(closedCandles[1].volume === 0, 'gap candle has 0 volume');
  assert(closedCandles[1].open === closedCandles[0].close, 'gap candle open = prev close');

  ce.destroy();
}

// ─── TEST 4: RSI Calculation ─────────────────────────────────────────────
console.log('TEST 4: RSI Calculation');
{
  const ai = new AIEngine();

  // Generate 30 candles with known pattern
  const closes = [44, 44.34, 44.09, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08,
                   45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64,
                   46.21, 46.25, 45.71, 46.45, 45.78, 45.35, 44.03, 44.18, 44.22, 44.57];

  const rsi = ai._calculateRSI(closes, 14);
  assert(rsi !== null, 'RSI calculated');
  assert(rsi > 0 && rsi < 100, `RSI in valid range: ${rsi}`);

  // All ascending → RSI should be high
  const bullish = Array.from({ length: 20 }, (_, i) => 100 + i * 2);
  const bullRsi = ai._calculateRSI(bullish, 14);
  assert(bullRsi > 70, `Bullish RSI should be > 70, got ${bullRsi}`);

  // All descending → RSI should be low
  const bearish = Array.from({ length: 20 }, (_, i) => 200 - i * 2);
  const bearRsi = ai._calculateRSI(bearish, 14);
  assert(bearRsi < 30, `Bearish RSI should be < 30, got ${bearRsi}`);
}

// ─── TEST 5: EMA Calculation ─────────────────────────────────────────────
console.log('TEST 5: EMA Calculation');
{
  const ai = new AIEngine();
  const data = [22.27, 22.19, 22.08, 22.17, 22.18, 22.13, 22.23, 22.43, 22.24, 22.29, 22.15, 22.39];
  const ema9 = ai._calculateEMA(data, 9);
  assert(ema9 !== null, 'EMA9 calculated');
  assert(Math.abs(ema9 - 22.27) < 0.1, `EMA9 reasonable: ${ema9}`);
}

// ─── TEST 6: Order Service ───────────────────────────────────────────────
console.log('TEST 6: Order Service');
{
  const os = new OrderService();
  os.initialize(100000);

  // Valid BUY
  const r1 = os.placeOrder({ symbol: 'TEST', side: 'BUY', type: 'MARKET', quantity: 10 }, 500);
  assert(r1.success === true, 'BUY order success');
  assert(os.balance === 95000, `Balance after buy: ${os.balance}`);

  const pos = os.getPosition('TEST');
  assert(pos !== null, 'Position exists after buy');
  assert(pos.quantity === 10, 'Position quantity');
  assert(pos.avgPrice === 500, 'Position avg price');

  // Average up
  const r2 = os.placeOrder({ symbol: 'TEST', side: 'BUY', type: 'MARKET', quantity: 10 }, 600);
  assert(r2.success === true, 'Average up success');
  const pos2 = os.getPosition('TEST');
  assert(pos2.quantity === 20, 'Position quantity after avg');
  assert(pos2.avgPrice === 550, `Avg price after averaging: ${pos2.avgPrice}`);

  // Partial sell
  const r3 = os.placeOrder({ symbol: 'TEST', side: 'SELL', type: 'MARKET', quantity: 5 }, 700);
  assert(r3.success === true, 'Partial sell success');
  const pos3 = os.getPosition('TEST');
  assert(pos3.quantity === 15, 'Position after partial sell');

  // Insufficient balance
  const r4 = os.placeOrder({ symbol: 'TEST2', side: 'BUY', type: 'MARKET', quantity: 10000 }, 500);
  assert(r4.success === false, 'Insufficient balance rejected');

  // Insufficient holdings
  const r5 = os.placeOrder({ symbol: 'TEST', side: 'SELL', type: 'MARKET', quantity: 100 }, 500);
  assert(r5.success === false, 'Insufficient holdings rejected');

  // Invalid order
  const r6 = os.placeOrder({ symbol: 'TEST', side: 'BUY', type: 'MARKET', quantity: -5 }, 500);
  assert(r6.success === false, 'Negative quantity rejected');

  os.destroy();
}

// ─── TEST 7: Trailing Stop-Loss ──────────────────────────────────────────
console.log('TEST 7: Trailing Stop-Loss');
{
  const os = new OrderService();
  os.initialize(100000);
  os.placeOrder({ symbol: 'TSL', side: 'BUY', type: 'MARKET', quantity: 10 }, 1000);

  // Activate 2% trailing stop
  os.activateTrailingStop('TSL', 2, 1000);
  const pos = os.getPosition('TSL');
  assert(pos.trailingStop !== null, 'Trailing stop activated');
  assert(pos.trailingStop.triggerPrice === 980, `Initial trigger: ${pos.trailingStop.triggerPrice}`);

  // Price moves up → trigger should move up
  os.processTickForTrailingStop('TSL', 1100);
  const pos2 = os.getPosition('TSL');
  assert(pos2.trailingStop.highWaterMark === 1100, 'HWM updated');
  assert(pos2.trailingStop.triggerPrice === 1078, `Trigger moved up: ${pos2.trailingStop.triggerPrice}`);

  // Price moves down but above trigger → no trigger
  const r1 = os.processTickForTrailingStop('TSL', 1085);
  assert(r1.triggered === false, 'Not triggered above trigger price');

  // Price hits trigger
  const r2 = os.processTickForTrailingStop('TSL', 1078);
  assert(r2.triggered === true, 'Trailing SL triggered');
  assert(r2.position.quantity === 10, 'Triggered position has correct qty');

  os.destroy();
}

// ─── TEST 8: Signal Spam Prevention ──────────────────────────────────────
console.log('TEST 8: Signal Spam Prevention');
{
  const ai = new AIEngine();

  // Simulate: first signal goes through, duplicate within cooldown blocked
  ai._lastSignals.set('SPAM', { action: 'BUY', timestamp: Date.now() });
  assert(ai._isSpam('SPAM', 'BUY') === true, 'Same action within cooldown = spam');
  assert(ai._isSpam('SPAM', 'SELL') === false, 'Different action = not spam');
  assert(ai._isSpam('OTHER', 'BUY') === false, 'Different symbol = not spam');

  ai.destroy();
}

// ─── TEST 9: Limit Order Matching ────────────────────────────────────────
console.log('TEST 9: Limit Order Matching');
{
  const os = new OrderService();
  os.initialize(100000);

  const r1 = os.placeOrder({ symbol: 'LIM', side: 'BUY', type: 'LIMIT', quantity: 10, limitPrice: 450 });
  assert(r1.success === true, 'Limit order placed');
  assert(r1.order.status === 'OPEN', 'Limit order is OPEN');

  // Price above limit → no fill
  os.checkPendingOrders('LIM', 500);
  assert(os.getPendingOrders().length === 1, 'Limit order still pending at 500');

  // Price at limit → fill
  os.checkPendingOrders('LIM', 450);
  assert(os.getPendingOrders().length === 0, 'Limit order filled at 450');
  assert(os.getPosition('LIM').quantity === 10, 'Position created from limit fill');

  os.destroy();
}

// ─── RESULTS ─────────────────────────────────────────────────────────────
console.log('\n' + '='.repeat(50));
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('ALL TESTS PASSED');
}
