import React, { useState } from 'react';
import { ClipboardList, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

const STATUS_CONFIG = {
  EXECUTED: { label: 'Executed', icon: CheckCircle, color: 'text-brand-primary', bg: 'bg-brand-primary/10' },
  PENDING: { label: 'Pending', icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  CANCELLED: { label: 'Cancelled', icon: XCircle, color: 'text-slate-400', bg: 'bg-slate-400/10' },
};

const TABS = ['All', 'Executed', 'Pending', 'Cancelled'];

export default function Orders() {
  const { orders } = useApp();
  const [activeTab, setActiveTab] = useState('All');
  const [orderTypeFilter, setOrderTypeFilter] = useState('All');

  const filtered = orders.filter(o => {
    const statusMatch = activeTab === 'All' || o.status === activeTab.toUpperCase();
    const typeMatch = orderTypeFilter === 'All' || o.type === orderTypeFilter;
    return statusMatch && typeMatch;
  });

  const executed = orders.filter(o => o.status === 'EXECUTED');
  const pending = orders.filter(o => o.status === 'PENDING');

  return (
    <div className="animate-fade-in max-w-3xl">
      <h1 className="text-white text-xl font-bold mb-5">Orders</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-4 text-center">
          <p className="text-slate-500 text-xs mb-1">Total Orders</p>
          <p className="text-white font-bold text-xl">{orders.length}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-brand-primary/20 rounded-xl p-4 text-center">
          <p className="text-slate-500 text-xs mb-1">Executed</p>
          <p className="text-brand-primary font-bold text-xl">{executed.length}</p>
        </div>
        <div className="bg-[#1a1a2e] border border-yellow-400/20 rounded-xl p-4 text-center">
          <p className="text-slate-500 text-xs mb-1">Pending</p>
          <p className="text-yellow-400 font-bold text-xl">{pending.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab
                  ? 'bg-brand-primary text-black'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {['All', 'BUY', 'SELL'].map(t => (
            <button
              key={t}
              onClick={() => setOrderTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                orderTypeFilter === t
                  ? t === 'BUY' ? 'bg-brand-primary/20 text-brand-primary'
                    : t === 'SELL' ? 'bg-red-500/20 text-red-400'
                    : 'bg-white/10 text-white'
                  : 'bg-white/[0.04] text-slate-500 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <ClipboardList size={48} className="text-slate-600 mb-4" />
          <p className="text-slate-400">No orders found</p>
        </div>
      ) : (
        <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-2xl overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-white/[0.06]">
            <div className="col-span-3 text-slate-500 text-xs font-medium">STOCK</div>
            <div className="col-span-2 text-slate-500 text-xs font-medium">TYPE</div>
            <div className="col-span-2 text-slate-500 text-xs font-medium text-right">QTY</div>
            <div className="col-span-2 text-slate-500 text-xs font-medium text-right">PRICE</div>
            <div className="col-span-3 text-slate-500 text-xs font-medium text-right">STATUS</div>
          </div>

          <div className="divide-y divide-white/[0.04]">
            {filtered.map((order, i) => {
              const config = STATUS_CONFIG[order.status];
              const StatusIcon = config.icon;
              const isDateHeader = i === 0 || filtered[i - 1]?.date !== order.date;

              return (
                <React.Fragment key={order.id}>
                  {isDateHeader && (
                    <div className="px-4 py-2 bg-white/[0.02]">
                      <span className="text-slate-500 text-xs font-medium">{order.date}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-12 gap-4 items-center px-4 py-3.5 hover:bg-white/[0.02] transition-colors">
                    <div className="col-span-3">
                      <p className="text-white font-semibold text-sm">{order.symbol}</p>
                      <p className="text-slate-500 text-xs">{order.time}</p>
                    </div>
                    <div className="col-span-2">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${order.type === 'BUY' ? 'bg-brand-primary/10 text-brand-primary' : 'bg-red-500/10 text-red-400'}`}>
                        {order.type}
                      </span>
                    </div>
                    <div className="col-span-2 text-right">
                      <span className="text-white text-sm">{order.qty}</span>
                    </div>
                    <div className="col-span-2 text-right">
                      <span className="text-white text-sm">₹{order.price.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1.5">
                      <StatusIcon size={13} className={config.color} />
                      <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
