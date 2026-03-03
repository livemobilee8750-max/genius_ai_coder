import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Briefcase, PieChart } from 'lucide-react';
import { stocks } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PieChart as RechartsPie, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#00d09c', '#1a73e8', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

export default function Portfolio() {
  const { portfolio, balance } = useApp();
  const navigate = useNavigate();

  const holdings = useMemo(() => portfolio.map(p => {
    const stock = stocks.find(s => s.id === p.stockId);
    if (!stock) return null;
    const currentValue = stock.price * p.qty;
    const invested = p.avgBuy * p.qty;
    const pnl = currentValue - invested;
    const pnlPct = (pnl / invested) * 100;
    return { ...p, stock, currentValue, invested, pnl, pnlPct };
  }).filter(Boolean), [portfolio]);

  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalInvested = holdings.reduce((s, h) => s + h.invested, 0);
  const totalPnl = totalValue - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const todayPnl = 2847.30;

  const pieData = holdings.map((h, i) => ({
    name: h.symbol,
    value: h.currentValue,
    color: COLORS[i % COLORS.length],
  }));

  if (holdings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <Briefcase size={56} className="text-slate-600 mb-4" />
        <h2 className="text-white text-xl font-semibold mb-2">No Holdings Yet</h2>
        <p className="text-slate-400 mb-6">Start investing to build your portfolio</p>
        <button onClick={() => navigate('/market')} className="btn-primary">
          Explore Stocks
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-white text-xl font-bold">Portfolio</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-brand-primary/20 to-blue-500/10 border border-brand-primary/20 rounded-2xl p-5">
          <p className="text-slate-400 text-sm mb-1">Total Value</p>
          <p className="text-white text-2xl font-bold">₹{totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
          <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${totalPnl >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
            {totalPnl >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            <span>{totalPnl >= 0 ? '+' : ''}₹{Math.abs(totalPnl).toFixed(0)} ({totalPnlPct.toFixed(2)}%)</span>
          </div>
        </div>
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-4">
          <p className="text-slate-400 text-xs mb-1">Invested</p>
          <p className="text-white text-lg font-bold">₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-4">
          <p className="text-slate-400 text-xs mb-1">Today's P&L</p>
          <p className="text-brand-primary text-lg font-bold">+₹{todayPnl.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-4">
          <p className="text-slate-400 text-xs mb-1">Available Cash</p>
          <p className="text-white text-lg font-bold">₹{balance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Holdings List */}
        <div className="lg:col-span-2 bg-[#1a1a2e] border border-white/[0.06] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-white/[0.06]">
            <h2 className="text-white font-semibold">Holdings ({holdings.length})</h2>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {holdings.map((h, i) => (
              <div
                key={h.stockId}
                onClick={() => navigate(`/stock/${h.stockId}`)}
                className="flex items-center gap-4 p-4 hover:bg-white/[0.03] cursor-pointer transition-colors"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${h.pnl >= 0 ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}
                  style={{ background: `${COLORS[i % COLORS.length]}15`, color: COLORS[i % COLORS.length] }}>
                  {h.symbol.slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold text-sm">{h.symbol}</span>
                    <span className="text-white font-semibold text-sm">₹{h.currentValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-slate-500 text-xs">{h.qty} shares · Avg ₹{h.avgBuy.toFixed(0)}</span>
                    <span className={`text-xs font-medium ${h.pnl >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                      {h.pnl >= 0 ? '+' : ''}₹{h.pnl.toFixed(0)} ({h.pnlPct.toFixed(2)}%)
                    </span>
                  </div>
                  {/* Mini progress bar */}
                  <div className="mt-2 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(h.currentValue / totalValue) * 100}%`,
                        background: COLORS[i % COLORS.length],
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pie chart + allocation */}
        <div className="space-y-4">
          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <h2 className="text-white font-semibold mb-4 flex items-center gap-2"><PieChart size={16} />Allocation</h2>
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 'Value']} contentStyle={{ background: '#1e2a3a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }} />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {pieData.map((d, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-slate-400">{d.name}</span>
                  </div>
                  <span className="text-slate-300">{((d.value / totalValue) * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-3 text-sm">Returns Summary</h3>
            <div className="space-y-3">
              {[
                { label: 'Total Return', value: totalPnl, pct: totalPnlPct },
                { label: "Today's Return", value: todayPnl, pct: 1.24 },
              ].map(r => (
                <div key={r.label} className="flex justify-between items-center">
                  <span className="text-slate-400 text-sm">{r.label}</span>
                  <div className="text-right">
                    <span className={`text-sm font-semibold block ${r.value >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                      {r.value >= 0 ? '+' : ''}₹{Math.abs(r.value).toFixed(0)}
                    </span>
                    <span className={`text-xs ${r.pct >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                      {r.pct >= 0 ? '+' : ''}{r.pct.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
