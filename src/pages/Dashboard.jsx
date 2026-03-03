import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, TrendingUp, Briefcase, Activity, Newspaper } from 'lucide-react';
import { indices, stocks, news, sectorPerformance, getIndexChartData } from '../data/mockData';
import { useApp } from '../context/AppContext';
import StockCard from '../components/StockCard';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';

const indexChartData = getIndexChartData('1D');

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1e2a3a] border border-white/10 rounded-lg px-3 py-2 shadow-xl">
        <p className="text-slate-400 text-xs">{label}</p>
        <p className="text-white font-semibold">₹{Number(payload[0].value).toFixed(2)}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { portfolio, balance } = useApp();
  const navigate = useNavigate();

  // Portfolio summary
  const portfolioValue = portfolio.reduce((sum, p) => {
    const stock = stocks.find(s => s.id === p.stockId);
    return sum + (stock ? stock.price * p.qty : 0);
  }, 0);
  const invested = portfolio.reduce((sum, p) => sum + p.avgBuy * p.qty, 0);
  const totalPnl = portfolioValue - invested;
  const totalPnlPct = invested > 0 ? (totalPnl / invested) * 100 : 0;

  const topGainers = [...stocks].sort((a, b) => b.changePercent - a.changePercent).slice(0, 4);
  const topLosers = [...stocks].sort((a, b) => a.changePercent - b.changePercent).slice(0, 4);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome + overview cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-1 bg-gradient-to-br from-brand-primary/20 to-blue-500/10 border border-brand-primary/20 rounded-2xl p-5">
          <p className="text-slate-400 text-sm mb-1">Portfolio Value</p>
          <p className="text-white text-2xl font-bold">₹{portfolioValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
          <div className={`flex items-center gap-1.5 mt-2 text-sm font-medium ${totalPnl >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
            {totalPnl >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
            <span>{totalPnl >= 0 ? '+' : ''}₹{Math.abs(totalPnl).toFixed(0)} ({totalPnlPct >= 0 ? '+' : ''}{totalPnlPct.toFixed(2)}%)</span>
          </div>
          <p className="text-slate-500 text-xs mt-2">Invested: ₹{invested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
        </div>

        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <p className="text-slate-400 text-sm mb-1">Available Balance</p>
          <p className="text-white text-2xl font-bold">₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
          <p className="text-slate-500 text-xs mt-2">Funds in account</p>
        </div>

        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <p className="text-slate-400 text-sm mb-1">Today's P&L</p>
          <p className="text-brand-primary text-2xl font-bold">+₹2,847</p>
          <div className="flex items-center gap-1 mt-2 text-brand-primary text-sm">
            <TrendingUp size={14} />
            <span>+1.24% today</span>
          </div>
        </div>

        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <p className="text-slate-400 text-sm mb-1">Holdings</p>
          <p className="text-white text-2xl font-bold">{portfolio.length} Stocks</p>
          <p className="text-slate-500 text-xs mt-2">Across {new Set(portfolio.map(p => stocks.find(s => s.id === p.stockId)?.sector)).size} sectors</p>
        </div>
      </div>

      {/* Index chart + Sectors */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h2 className="text-white font-semibold">NIFTY 50</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-white text-2xl font-bold">22,456.80</span>
                <span className="text-brand-primary text-sm font-medium">▲ 123.45 (0.55%)</span>
              </div>
            </div>
            <Activity size={20} className="text-brand-primary" />
          </div>
          <div className="mt-4" style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={indexChartData}>
                <defs>
                  <linearGradient id="niftyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d09c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00d09c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => v.toFixed(0)} width={55} domain={['auto', 'auto']} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="price" stroke="#00d09c" strokeWidth={2} fill="url(#niftyGrad)" dot={false} activeDot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Sector Performance</h2>
          <div className="space-y-2.5">
            {sectorPerformance.map(s => (
              <div key={s.sector} className="flex items-center gap-3">
                <span className="text-slate-400 text-xs w-20 shrink-0">{s.sector}</span>
                <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.abs(s.change) * 30 + 10}%`, background: s.change >= 0 ? '#00d09c' : '#ef4444' }}
                  />
                </div>
                <span className={`text-xs font-medium w-14 text-right ${s.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                  {s.change >= 0 ? '+' : ''}{s.change}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Indices row */}
      <div>
        <h2 className="text-white font-semibold mb-3">Market Indices</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {indices.map(idx => (
            <div key={idx.name} className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-3">
              <p className="text-slate-400 text-xs truncate">{idx.name}</p>
              <p className="text-white font-bold mt-1">{idx.value.toLocaleString('en-IN')}</p>
              <p className={`text-xs font-medium mt-0.5 ${idx.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                {idx.change >= 0 ? '+' : ''}{idx.changePercent.toFixed(2)}%
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Top Gainers & Losers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold flex items-center gap-2"><ArrowUpRight size={18} className="text-brand-primary" />Top Gainers</h2>
            <button onClick={() => navigate('/market')} className="text-brand-primary text-xs hover:underline">See all</button>
          </div>
          <div className="space-y-2">
            {topGainers.map(s => <StockCard key={s.id} stock={s} compact />)}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold flex items-center gap-2"><ArrowDownRight size={18} className="text-red-400" />Top Losers</h2>
            <button onClick={() => navigate('/market')} className="text-brand-primary text-xs hover:underline">See all</button>
          </div>
          <div className="space-y-2">
            {topLosers.map(s => <StockCard key={s.id} stock={s} compact />)}
          </div>
        </div>
      </div>

      {/* News */}
      <div>
        <h2 className="text-white font-semibold mb-3 flex items-center gap-2"><Newspaper size={18} />Market News</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {news.map(n => (
            <div key={n.id} className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-4 hover:border-white/10 transition-colors cursor-pointer">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs bg-brand-primary/10 text-brand-primary px-2 py-0.5 rounded-full">{n.category}</span>
                <span className="text-slate-500 text-xs">{n.time}</span>
              </div>
              <p className="text-white text-sm font-medium leading-snug">{n.title}</p>
              <p className="text-slate-500 text-xs mt-2">{n.source}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
