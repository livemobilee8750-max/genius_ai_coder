import React from 'react';
import { indices } from '../data/mockData';

export default function MarketTicker() {
  const items = [...indices, ...indices];
  return (
    <div className="fixed top-16 left-0 right-0 z-40 bg-[#0a0a14] border-b border-white/[0.06] h-8 overflow-hidden">
      <div className="flex items-center h-full ticker-animation whitespace-nowrap">
        {items.map((idx, i) => (
          <span key={i} className="inline-flex items-center gap-2 px-6">
            <span className="text-slate-400 text-xs font-medium">{idx.name}</span>
            <span className="text-white text-xs font-semibold">{idx.value.toLocaleString('en-IN')}</span>
            <span className={`text-xs font-medium ${idx.change >= 0 ? 'text-brand-primary' : 'text-red-400'}`}>
              {idx.change >= 0 ? '▲' : '▼'} {Math.abs(idx.changePercent).toFixed(2)}%
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
