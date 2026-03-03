import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Notification() {
  const { notification } = useApp();
  if (!notification) return null;

  const isSuccess = notification.type === 'success';
  return (
    <div className={`fixed bottom-20 md:bottom-6 right-4 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border animate-slide-up ${
      isSuccess ? 'bg-brand-primary/10 border-brand-primary/20 text-brand-primary' : 'bg-red-500/10 border-red-500/20 text-red-400'
    }`}>
      {isSuccess ? <CheckCircle size={18} /> : <XCircle size={18} />}
      <span className="text-sm font-medium">{notification.msg}</span>
    </div>
  );
}
