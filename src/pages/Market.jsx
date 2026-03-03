import React, { useState, useMemo } from 'react';
import { Search, TrendingUp, TrendingDown, Filter } from 'lucide-react';
import { stocks } from '../data/mockData';
import StockCard from '../components/StockCard';

const TABS = ['All', 'Gainers', 'Losers', 'IT', 'Banking', 'Pharma', 'Auto', 'Energy'];

export default function Market() {
  const [activeTab, setActiveTab] = useState('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('volume');
  const [viewMode, setViewMode] = useState('grid');

  const filtered = useMemo(() => {
    let list = [...stocks];

    if (query) {
      list = list.filter(s =>
        s.symbol.toLowerCase().includes(query.toLowerCase()) ||
        s.name.toLowerCase().includes(query.toLowerCase())
      );
    }

    if (activeTab === 'Gainers') list = list.filter(s => s.change > 0);
    else if (activeTab === 'Losers') list = list.filter(s => s.change < 0);
    else if (!['All'].includes(activeTab)) list = list.filter(s => s.sector === activeTab);

    if (sortBy === 'volume') list.sort((a, b) => b.volume - a.volume);
    else if (sortBy === 'change') list.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
    else if (sortBy === 'price') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'name') list.sort((a, b) => a.symbol.localeCompare(b.symbol));

    return list;
  }, [activeTab, query, sortBy]);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-white text-xl font-bold">Market</h1>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="w-2 h-2 bg-brand-primary rounded-full animate-pulse inline-block"></span>
          Live Prices
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search stocks..."
            className="w-full bg-[#1a1a2e] border border-white/[0.06] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-primary/40 transition-colors"
          />
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl px-3 py-2.5 text-sm text-slate-300 focus:outline-none cursor-pointer"
        >
          <option value="volume">Sort: Volume</option>
          <option value="change">Sort: Change%</option>
          <option value="price">Sort: Price</option>
          <option value="name">Sort: A-Z</option>
        </select>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 mb-5 scrollbar-none">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab
                ? 'bg-brand-primary text-black'
                : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Market Summary Bar */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
          <p className="text-slate-500 text-xs mb-1">Advancing</p>
          <p className="text-brand-primary font-bold text-lg">{stocks.filter(s => s.change > 0).length}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
          <p className="text-slate-500 text-xs mb-1">Declining</p>
          <p className="text-red-400 font-bold text-lg">{stocks.filter(s => s.change < 0).length}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3 text-center">
          <p className="text-slate-500 text-xs mb-1">Unchanged</p>
          <p className="text-slate-300 font-bold text-lg">{stocks.filter(s => s.change === 0).length}</p>
        </div>
      </div>

      {/* Stock List */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <TrendingUp size={40} className="mx-auto mb-3 opacity-30" />
          <p>No stocks found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map(stock => <StockCard key={stock.id} stock={stock} />)}
        </div>
      )}
    </div>
  );
}
