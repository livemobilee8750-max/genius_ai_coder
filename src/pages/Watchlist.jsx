import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, TrendingUp, TrendingDown, Plus, Trash2 } from 'lucide-react';
import { stocks } from '../data/mockData';
import { useApp } from '../context/AppContext';

export default function Watchlist() {
  const { watchlist, toggleWatchlist } = useApp();
  const navigate = useNavigate();

  const watchedStocks = stocks.filter(s => watchlist.includes(s.id));
  const totalGainers = watchedStocks.filter(s => s.change > 0).length;
  const totalLosers = watchedStocks.filter(s => s.change < 0).length;

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-white text-xl font-bold">Watchlist</h1>
        <button onClick={() => navigate('/market')} className="flex items-center gap-2 text-brand-primary text-sm hover:underline">
          <Plus size={16} />
          Add stocks
        </button>
      </div>

      {/* Summary */}
      {watchedStocks.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
            <p className="text-slate-500 text-xs mb-1">Watching</p>
            <p className="text-white font-bold text-xl">{watchedStocks.length}</p>
          </div>
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
            <p className="text-slate-500 text-xs mb-1">Up</p>
            <p className="text-brand-primary font-bold text-xl">{totalGainers}</p>
          </div>
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
            <p className="text-slate-500 text-xs mb-1">Down</p>
            <p className="text-red-400 font-bold text-xl">{totalLosers}</p>
          </div>
        </div>
      )}

      {watchedStocks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <Star size={56} className="text-slate-600 mb-4" />
          <h2 className="text-white text-xl font-semibold mb-2">Watchlist is Empty</h2>
          <p className="text-slate-400 mb-6">Add stocks you want to track</p>
          <button onClick={() => navigate('/market')} className="btn-primary">
            Browse Market
          </button>
        </div>
      ) : (
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl overflow-hidden">
          {watchedStocks.map((stock, i) => {
            const isUp = stock.change >= 0;
            return (
              <div
                key={stock.id}
                className={`flex items-center gap-4 px-4 py-4 hover:bg-white/[0.03] transition-colors ${i > 0 ? 'border-t border-white/[0.05]' : ''}`}
              >
                <div
                  className="flex-1 flex items-center gap-3 cursor-pointer"
                  onClick={() => navigate(`/stock/${stock.id}`)}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${isUp ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}>
                    {stock.symbol.slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-semibold text-sm">{stock.symbol}</span>
                      <span className="text-white font-bold text-sm">₹{stock.price.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-slate-500 text-xs">{stock.name.length > 28 ? stock.name.slice(0, 28) + '…' : stock.name}</span>
                      <div className={`flex items-center gap-1 text-xs font-medium ${isUp ? 'text-brand-primary' : 'text-red-400'}`}>
                        {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        <span>{isUp ? '+' : ''}{stock.change.toFixed(2)} ({isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => toggleWatchlist(stock.id)}
                  className="ml-2 p-2 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-all shrink-0"
                  title="Remove from watchlist"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Suggestions */}
      {watchedStocks.length < stocks.length && (
        <div className="mt-6">
          <h2 className="text-slate-400 text-sm mb-3">You might also like</h2>
          <div className="space-y-2">
            {stocks.filter(s => !watchlist.includes(s.id)).slice(0, 4).map(stock => (
              <div key={stock.id} className="flex items-center justify-between bg-[#1a1a2e] border border-white/[0.06] rounded-xl px-4 py-3">
                <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => navigate(`/stock/${stock.id}`)}>
                  <div className="w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-xs font-bold text-slate-300">
                    {stock.symbol.slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{stock.symbol}</p>
                    <p className="text-slate-500 text-xs">{stock.sector}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-white text-sm font-semibold">₹{stock.price.toLocaleString('en-IN')}</p>
                    <p className={`text-xs ${stock.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>{stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%</p>
                  </div>
                  <button
                    onClick={() => toggleWatchlist(stock.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-yellow-400 hover:bg-yellow-400/10 transition-all"
                  >
                    <Star size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
