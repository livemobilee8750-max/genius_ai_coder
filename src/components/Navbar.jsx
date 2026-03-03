import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Bell, User, TrendingUp, X } from 'lucide-react';
import { stocks } from '../data/mockData';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const { balance } = useApp();
  const navigate = useNavigate();

  const handleSearch = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (val.length > 0) {
      const filtered = stocks.filter(s =>
        s.symbol.toLowerCase().includes(val.toLowerCase()) ||
        s.name.toLowerCase().includes(val.toLowerCase())
      );
      setResults(filtered.slice(0, 6));
      setShowSearch(true);
    } else {
      setResults([]);
      setShowSearch(false);
    }
  };

  const handleSelect = (stock) => {
    setQuery('');
    setResults([]);
    setShowSearch(false);
    navigate(`/stock/${stock.id}`);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 bg-[#0f0f1a] border-b border-white/[0.06]">
      <div className="h-full max-w-screen-2xl mx-auto px-4 flex items-center gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center">
            <TrendingUp size={18} className="text-black" />
          </div>
          <span className="text-white font-bold text-lg hidden sm:block">StockPro</span>
        </Link>

        {/* Search */}
        <div className="flex-1 max-w-xl relative mx-auto">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={handleSearch}
              onBlur={() => setTimeout(() => setShowSearch(false), 200)}
              onFocus={() => query && setShowSearch(true)}
              placeholder="Search stocks, ETFs..."
              className="w-full bg-white/[0.06] border border-white/[0.08] rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-primary/40 transition-colors"
            />
            {query && (
              <button onClick={() => { setQuery(''); setShowSearch(false); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Search dropdown */}
          {showSearch && results.length > 0 && (
            <div className="absolute top-full mt-2 left-0 right-0 bg-[#1a1a2e] border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50">
              {results.map(stock => (
                <button key={stock.id} onClick={() => handleSelect(stock)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors text-left">
                  <div>
                    <div className="text-white text-sm font-medium">{stock.symbol}</div>
                    <div className="text-slate-500 text-xs">{stock.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-white text-sm">₹{stock.price.toLocaleString('en-IN')}</div>
                    <div className={`text-xs ${stock.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                      {stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 bg-white/[0.04] px-3 py-1.5 rounded-lg">
            <span className="text-slate-500 text-xs">Balance</span>
            <span className="text-brand-primary font-semibold text-sm">₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
          </div>
          <button className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors relative">
            <Bell size={17} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-primary rounded-full"></span>
          </button>
          <button className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-blue-500 flex items-center justify-center text-black font-bold text-sm">
            A
          </button>
        </div>
      </div>
    </nav>
  );
}
