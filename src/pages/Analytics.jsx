import React from 'react';
import { BarChart2, TrendingUp } from 'lucide-react';
import { stocks, sectorPerformance } from '../data/mockData';
import { useApp } from '../context/AppContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, LineChart, Line
} from 'recharts';

const monthlyData = [
  { month: 'Sep', return: -2.1 }, { month: 'Oct', return: 4.3 },
  { month: 'Nov', return: 6.8 }, { month: 'Dec', return: -1.2 },
  { month: 'Jan', return: 8.4 }, { month: 'Feb', return: 3.7 },
  { month: 'Mar', return: 2.1 },
];

const radarData = [
  { subject: 'IT', value: 85 }, { subject: 'Banking', value: 60 },
  { subject: 'Energy', value: 45 }, { subject: 'Auto', value: 70 },
  { subject: 'Pharma', value: 55 }, { subject: 'Finance', value: 40 },
];

export default function Analytics() {
  const { portfolio } = useApp();

  const gainers = stocks.filter(s => s.change > 0);
  const losers = stocks.filter(s => s.change < 0);
  const avgGain = gainers.length ? gainers.reduce((s, g) => s + g.changePercent, 0) / gainers.length : 0;
  const avgLoss = losers.length ? losers.reduce((s, l) => s + l.changePercent, 0) / losers.length : 0;

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-white text-xl font-bold flex items-center gap-2">
        <BarChart2 size={22} className="text-brand-primary" />
        Analytics
      </h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Portfolio XIRR', value: '+18.4%', color: 'text-brand-primary' },
          { label: 'Avg Gain (Gainers)', value: `+${avgGain.toFixed(2)}%`, color: 'text-brand-primary' },
          { label: 'Avg Loss (Losers)', value: `${avgLoss.toFixed(2)}%`, color: 'text-red-400' },
          { label: 'Win Rate', value: `${Math.round((gainers.length / stocks.length) * 100)}%`, color: 'text-white' },
        ].map(m => (
          <div key={m.label} className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-4">
            <p className="text-slate-500 text-xs mb-1">{m.label}</p>
            <p className={`font-bold text-xl ${m.color}`}>{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Returns */}
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Monthly Returns (%)</h2>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Return']}
                  contentStyle={{ background: '#1e2a3a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="return" radius={[4, 4, 0, 0]}>
                  {monthlyData.map((d, i) => (
                    <rect key={i} fill={d.return >= 0 ? '#00d09c' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sector Radar */}
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Sector Exposure</h2>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                <Radar name="Exposure" dataKey="value" stroke="#00d09c" fill="#00d09c" fillOpacity={0.15} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sector Performance Bar */}
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Today's Sector Performance</h2>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sectorPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                <YAxis dataKey="sector" type="category" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                <Tooltip formatter={(v) => [`${v}%`, 'Change']} contentStyle={{ background: '#1e2a3a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }} />
                <Bar dataKey="change" radius={[0, 4, 4, 0]}>
                  {sectorPerformance.map((d, i) => (
                    <rect key={i} fill={d.change >= 0 ? '#00d09c' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Performers */}
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Top Performers Today</h2>
          <div className="space-y-3">
            {[...stocks].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent)).slice(0, 5).map((s, i) => (
              <div key={s.id} className="flex items-center gap-3">
                <span className="text-slate-600 text-xs w-4">{i + 1}</span>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-white text-sm font-medium">{s.symbol}</span>
                    <span className={`text-sm font-semibold ${s.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
                      {s.change >= 0 ? '+' : ''}{s.changePercent.toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(Math.abs(s.changePercent) / 2) * 100}%`,
                        background: s.change >= 0 ? '#00d09c' : '#ef4444',
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
