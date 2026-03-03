import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import MarketTicker from './components/MarketTicker';
import Notification from './components/Notification';
import Dashboard from './pages/Dashboard';
import Market from './pages/Market';
import StockDetail from './pages/StockDetail';
import Portfolio from './pages/Portfolio';
import Watchlist from './pages/Watchlist';
import Orders from './pages/Orders';
import Analytics from './pages/Analytics';

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-[#0f0f1a]">
      <Navbar />
      <MarketTicker />
      <Sidebar />
      <main className="md:ml-56 pt-24 pb-20 md:pb-8 px-4 md:px-6 max-w-[1600px]">
        {children}
      </main>
      <Notification />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout><Dashboard /></Layout>} />
          <Route path="/market" element={<Layout><Market /></Layout>} />
          <Route path="/stock/:id" element={<Layout><StockDetail /></Layout>} />
          <Route path="/portfolio" element={<Layout><Portfolio /></Layout>} />
          <Route path="/watchlist" element={<Layout><Watchlist /></Layout>} />
          <Route path="/orders" element={<Layout><Orders /></Layout>} />
          <Route path="/analytics" element={<Layout><Analytics /></Layout>} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
