import React, { createContext, useContext, useState, useCallback } from 'react';
import { stocks, portfolio as initialPortfolio, defaultWatchlist, orders as initialOrders } from '../data/mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [watchlist, setWatchlist] = useState(defaultWatchlist);
  const [portfolio, setPortfolio] = useState(initialPortfolio);
  const [orders, setOrders] = useState(initialOrders);
  const [balance, setBalance] = useState(125000.00);
  const [notification, setNotification] = useState(null);

  const toggleWatchlist = useCallback((stockId) => {
    setWatchlist(prev =>
      prev.includes(stockId) ? prev.filter(id => id !== stockId) : [...prev, stockId]
    );
  }, []);

  const showNotification = useCallback((msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const placeOrder = useCallback((stockId, type, qty, price) => {
    const stock = stocks.find(s => s.id === stockId);
    if (!stock) return false;

    const total = qty * price;
    if (type === 'BUY' && total > balance) {
      showNotification('Insufficient balance!', 'error');
      return false;
    }

    const newOrder = {
      id: `ORD${String(orders.length + 1).padStart(3, '0')}`,
      symbol: stock.symbol,
      type,
      qty,
      price,
      status: 'EXECUTED',
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      date: 'Today',
    };

    setOrders(prev => [newOrder, ...prev]);

    if (type === 'BUY') {
      setBalance(prev => prev - total);
      setPortfolio(prev => {
        const existing = prev.find(p => p.stockId === stockId);
        if (existing) {
          const newQty = existing.qty + qty;
          const newAvg = ((existing.qty * existing.avgBuy) + (qty * price)) / newQty;
          return prev.map(p => p.stockId === stockId ? { ...p, qty: newQty, avgBuy: newAvg } : p);
        }
        return [...prev, { stockId, symbol: stock.symbol, name: stock.name, qty, avgBuy: price }];
      });
      showNotification(`Bought ${qty} shares of ${stock.symbol}`, 'success');
    } else {
      const holding = portfolio.find(p => p.stockId === stockId);
      if (!holding || holding.qty < qty) {
        showNotification('Insufficient shares to sell!', 'error');
        return false;
      }
      setBalance(prev => prev + total);
      setPortfolio(prev => {
        const updated = prev.map(p => {
          if (p.stockId === stockId) {
            const newQty = p.qty - qty;
            return newQty > 0 ? { ...p, qty: newQty } : null;
          }
          return p;
        }).filter(Boolean);
        return updated;
      });
      showNotification(`Sold ${qty} shares of ${stock.symbol}`, 'success');
    }
    return true;
  }, [balance, orders.length, portfolio, showNotification]);

  return (
    <AppContext.Provider value={{
      watchlist, toggleWatchlist,
      portfolio, orders,
      balance,
      placeOrder,
      notification,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
