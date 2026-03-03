import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, TrendingUp, TrendingDown, Info, ChevronUp, ChevronDown } from 'lucide-react';
import { stocks } from '../data/mockData';
import { useApp } from '../context/AppContext';
import Chart from '../components/Chart';

function StatRow({ label, value, subValue }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-white/[0.05]">
      <span className="text-slate-400 text-sm">{label}</span>
      <div className="text-right">
        <span className="text-white text-sm font-medium">{value}</span>
        {subValue && <p className="text-slate-500 text-xs">{subValue}</p>}
      </div>
    </div>
  );
}

export default function StockDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { watchlist, toggleWatchlist, placeOrder, portfolio, balance } = useApp();
  const [orderType, setOrderType] = useState('BUY');
  const [qty, setQty] = useState(1);
  const [orderMode, setOrderMode] = useState('MARKET');
  const [limitPrice, setLimitPrice] = useState('');
  const [showOrderPanel, setShowOrderPanel] = useState(false);

  const stock = stocks.find(s => s.id === parseInt(id));
  if (!stock) return (
    <div className="text-center py-20 text-slate-400">
      <p>Stock not found</p>
      <button onClick={() => navigate('/market')} className="mt-4 text-brand-primary hover:underline">Back to Market</button>
    </div>
  );

  const isUp = stock.change >= 0;
  const isWatched = watchlist.includes(stock.id);
  const holding = portfolio.find(p => p.stockId === stock.id);
  const executePrice = orderMode === 'MARKET' ? stock.price : parseFloat(limitPrice) || stock.price;
  const totalCost = qty * executePrice;
  const canBuy = balance >= totalCost;
  const canSell = holding && holding.qty >= qty;

  const handleOrder = () => {
    const success = placeOrder(stock.id, orderType, qty, executePrice);
    if (success) setShowOrderPanel(false);
  };

  return (
    <div className="animate-fade-in max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-5">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${isUp ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}>
              {stock.symbol.slice(0, 2)}
            </div>
            <div>
              <h1 className="text-white font-bold text-xl">{stock.symbol}</h1>
              <p className="text-slate-400 text-sm">{stock.name}</p>
            </div>
          </div>
        </div>
        <button
          onClick={() => toggleWatchlist(stock.id)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-sm ${isWatched ? 'bg-yellow-400/10 border-yellow-400/30 text-yellow-400' : 'border-white/10 text-slate-400 hover:border-white/20'}`}
        >
          <Star size={15} fill={isWatched ? 'currentColor' : 'none'} />
          {isWatched ? 'Watching' : 'Watchlist'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Chart + Stats */}
        <div className="lg:col-span-2 space-y-4">
          {/* Price */}
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-white text-3xl font-bold">₹{stock.price.toLocaleString('en-IN')}</p>
                <div className={`flex items-center gap-2 mt-1 ${isUp ? 'text-brand-primary' : 'text-red-400'}`}>
                  {isUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  <span className="font-semibold">{isUp ? '+' : ''}₹{stock.change.toFixed(2)}</span>
                  <span>({isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
                  <span className="text-slate-500 text-xs">Today</span>
                </div>
              </div>
              <span className="text-xs bg-white/[0.06] text-slate-400 px-2 py-1 rounded-lg">{stock.sector}</span>
            </div>
            <Chart stockId={stock.id} isPositive={isUp} height={260} />
          </div>

          {/* Today's Range */}
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-4">Today's Range</h3>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-red-400 text-sm font-medium">₹{stock.low.toLocaleString('en-IN')}</span>
              <div className="flex-1 h-2 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-brand-primary rounded-full"
                  style={{ width: `${((stock.price - stock.low) / (stock.high - stock.low)) * 100}%` }}
                />
              </div>
              <span className="text-brand-primary text-sm font-medium">₹{stock.high.toLocaleString('en-IN')}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-slate-500 text-xs mb-1">Open</p>
                <p className="text-white font-semibold">₹{stock.open.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-slate-500 text-xs mb-1">Prev Close</p>
                <p className="text-white font-semibold">₹{stock.prevClose.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-slate-500 text-xs mb-1">52W High</p>
                <p className="text-brand-primary font-semibold">₹{stock.weekHigh52.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-slate-500 text-xs mb-1">52W Low</p>
                <p className="text-red-400 font-semibold">₹{stock.weekLow52.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>

          {/* Fundamentals */}
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-2">Fundamentals</h3>
            <StatRow label="Market Cap" value={stock.marketCap} />
            <StatRow label="P/E Ratio" value={stock.pe.toFixed(1)} />
            <StatRow label="EPS (TTM)" value={`₹${stock.eps}`} />
            <StatRow label="Dividend Yield" value={`${stock.dividendYield}%`} />
            <StatRow label="ROE" value={`${stock.roe}%`} />
            <StatRow label="Debt/Equity" value={stock.debtEquity} />
            <StatRow label="Beta" value={stock.beta} />
            <StatRow label="Avg. Volume" value={`${(stock.avgVolume / 1e6).toFixed(2)}M`} />
          </div>

          {/* About */}
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-2">About {stock.symbol}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{stock.description}</p>
          </div>
        </div>

        {/* Right: Order Panel */}
        <div className="space-y-4">
          {/* Current Holding */}
          {holding && (
            <div className="bg-[#1a1a2e] border border-brand-primary/20 rounded-2xl p-4">
              <h3 className="text-white font-semibold mb-3 text-sm">Your Holdings</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Qty</span>
                  <span className="text-white font-medium">{holding.qty}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Avg. Buy Price</span>
                  <span className="text-white font-medium">₹{holding.avgBuy.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Current Value</span>
                  <span className="text-white font-medium">₹{(stock.price * holding.qty).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">P&L</span>
                  <span className={`font-semibold ${(stock.price - holding.avgBuy) >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                    {(stock.price - holding.avgBuy) >= 0 ? '+' : ''}₹{((stock.price - holding.avgBuy) * holding.qty).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Order Form */}
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            {/* BUY/SELL toggle */}
            <div className="flex rounded-xl bg-white/[0.04] p-1 mb-4">
              {['BUY', 'SELL'].map(t => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                    orderType === t
                      ? t === 'BUY' ? 'bg-brand-primary text-black' : 'bg-red-500 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Order Mode */}
            <div className="flex gap-2 mb-4">
              {['MARKET', 'LIMIT'].map(m => (
                <button
                  key={m}
                  onClick={() => setOrderMode(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    orderMode === m ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Price */}
            {orderMode === 'MARKET' ? (
              <div className="mb-4">
                <label className="text-slate-400 text-xs mb-1 block">Market Price</label>
                <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white font-semibold">
                  ₹{stock.price.toLocaleString('en-IN')}
                </div>
              </div>
            ) : (
              <div className="mb-4">
                <label className="text-slate-400 text-xs mb-1 block">Limit Price</label>
                <input
                  type="number"
                  value={limitPrice}
                  onChange={e => setLimitPrice(e.target.value)}
                  placeholder={stock.price.toFixed(2)}
                  className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-primary/40 transition-colors"
                />
              </div>
            )}

            {/* Quantity */}
            <div className="mb-4">
              <label className="text-slate-400 text-xs mb-1 block">Quantity</label>
              <div className="flex items-center gap-2">
                <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-white hover:bg-white/10 transition-colors">
                  <ChevronDown size={18} />
                </button>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-2.5 text-white text-center focus:outline-none focus:border-brand-primary/40 transition-colors"
                />
                <button onClick={() => setQty(qty + 1)} className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-white hover:bg-white/10 transition-colors">
                  <ChevronUp size={18} />
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="bg-white/[0.04] rounded-xl p-3 mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-400">Total Amount</span>
                <span className="text-white font-bold">₹{totalCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Available Balance</span>
                <span className={balance >= totalCost ? 'text-brand-primary' : 'text-red-400'}>₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              </div>
            </div>

            {/* Submit */}
            <button
              onClick={handleOrder}
              disabled={orderType === 'BUY' ? !canBuy : !canSell}
              className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
                orderType === 'BUY'
                  ? 'bg-brand-primary text-black hover:bg-opacity-90'
                  : 'bg-red-500 text-white hover:bg-red-600'
              }`}
            >
              {orderType === 'BUY'
                ? canBuy ? `Buy ${qty} Share${qty > 1 ? 's' : ''}` : 'Insufficient Balance'
                : canSell ? `Sell ${qty} Share${qty > 1 ? 's' : ''}` : 'Insufficient Shares'
              }
            </button>

            {orderType === 'SELL' && !holding && (
              <p className="text-center text-slate-500 text-xs mt-2">You don't hold any {stock.symbol} shares</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
