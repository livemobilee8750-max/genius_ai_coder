import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, TrendingUp, TrendingDown } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function StockCard({ stock, compact = false }) {
  const { watchlist, toggleWatchlist } = useApp();
  const navigate = useNavigate();
  const isUp = stock.change >= 0;
  const isWatched = watchlist.includes(stock.id);

  if (compact) {
    return (
      <div
        onClick={() => navigate(`/stock/${stock.id}`)}
        className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] cursor-pointer transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold ${isUp ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}>
            {stock.symbol.slice(0, 2)}
          </div>
          <div>
            <div className="text-white text-sm font-medium">{stock.symbol}</div>
            <div className="text-slate-500 text-xs">{stock.sector}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-white text-sm font-semibold">₹{stock.price.toLocaleString('en-IN')}</div>
          <div className={`text-xs font-medium ${isUp ? 'text-brand-primary' : 'text-red-400'}`}>
            {isUp ? '+' : ''}{stock.change.toFixed(2)} ({isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%)
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-4 card-hover cursor-pointer relative group"
      onClick={() => navigate(`/stock/${stock.id}`)}
    >
      <button
        onClick={(e) => { e.stopPropagation(); toggleWatchlist(stock.id); }}
        className={`absolute top-3 right-3 p-1.5 rounded-lg transition-all ${isWatched ? 'text-yellow-400' : 'text-slate-600 hover:text-slate-400'}`}
      >
        <Star size={15} fill={isWatched ? 'currentColor' : 'none'} />
      </button>

      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${isUp ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}>
          {stock.symbol.slice(0, 2)}
        </div>
        <div className="min-w-0">
          <div className="text-white font-semibold text-sm truncate">{stock.symbol}</div>
          <div className="text-slate-500 text-xs truncate">{stock.name}</div>
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <div className="text-white font-bold text-lg">₹{stock.price.toLocaleString('en-IN')}</div>
          <div className={`flex items-center gap-1 text-sm font-medium mt-0.5 ${isUp ? 'text-brand-primary' : 'text-red-400'}`}>
            {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>{isUp ? '+' : ''}{stock.change.toFixed(2)} ({isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-slate-500 text-xs">Vol</div>
          <div className="text-slate-300 text-xs font-medium">{(stock.volume / 1e6).toFixed(2)}M</div>
        </div>
      </div>
    </div>
  );
}
