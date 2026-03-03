// Mock stock market data

export const indices = [
  { name: 'NIFTY 50', value: 22456.80, change: 123.45, changePercent: 0.55, high: 22502.30, low: 22312.10 },
  { name: 'SENSEX', value: 73876.50, change: 410.20, changePercent: 0.56, high: 74012.80, low: 73421.00 },
  { name: 'BANK NIFTY', value: 47823.60, change: -89.30, changePercent: -0.19, high: 48102.50, low: 47621.40 },
  { name: 'NIFTY IT', value: 35642.90, change: 312.70, changePercent: 0.89, high: 35810.20, low: 35287.60 },
  { name: 'NIFTY MIDCAP', value: 47129.40, change: 256.80, changePercent: 0.55, high: 47312.00, low: 46892.30 },
  { name: 'NIFTY PHARMA', value: 19847.60, change: -45.20, changePercent: -0.23, high: 19952.80, low: 19736.40 },
];

export const stocks = [
  {
    id: 1, symbol: 'RELIANCE', name: 'Reliance Industries Ltd', sector: 'Energy',
    price: 2847.55, change: 34.20, changePercent: 1.22,
    open: 2820.00, high: 2861.50, low: 2815.30, prevClose: 2813.35,
    volume: 8423156, avgVolume: 6891234, marketCap: '19.26L Cr',
    pe: 28.4, eps: 100.3, beta: 0.95, weekHigh52: 3024.90, weekLow52: 2180.50,
    dividendYield: 0.35, roe: 10.2, debtEquity: 0.42,
    description: 'Reliance Industries Limited is an Indian multinational conglomerate company, headquartered in Mumbai.',
  },
  {
    id: 2, symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT',
    price: 3912.80, change: 48.60, changePercent: 1.26,
    open: 3870.00, high: 3928.45, low: 3862.10, prevClose: 3864.20,
    volume: 2341876, avgVolume: 2156789, marketCap: '14.18L Cr',
    pe: 31.2, eps: 125.5, beta: 0.72, weekHigh52: 4255.00, weekLow52: 3311.00,
    dividendYield: 1.38, roe: 47.8, debtEquity: 0.01,
    description: 'Tata Consultancy Services is an Indian multinational IT services and consulting company.',
  },
  {
    id: 3, symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking',
    price: 1634.75, change: -12.30, changePercent: -0.75,
    open: 1650.00, high: 1658.90, low: 1628.45, prevClose: 1647.05,
    volume: 9876543, avgVolume: 8765432, marketCap: '12.48L Cr',
    pe: 20.8, eps: 78.6, beta: 1.02, weekHigh52: 1794.00, weekLow52: 1363.55,
    dividendYield: 1.12, roe: 16.5, debtEquity: 8.24,
    description: 'HDFC Bank Limited is an Indian banking and financial services company headquartered in Mumbai.',
  },
  {
    id: 4, symbol: 'INFY', name: 'Infosys Ltd', sector: 'IT',
    price: 1789.30, change: 22.45, changePercent: 1.27,
    open: 1770.00, high: 1796.80, low: 1765.20, prevClose: 1766.85,
    volume: 4532187, avgVolume: 4123456, marketCap: '7.46L Cr',
    pe: 27.5, eps: 65.1, beta: 0.68, weekHigh52: 1934.00, weekLow52: 1351.40,
    dividendYield: 2.35, roe: 34.2, debtEquity: 0.05,
    description: 'Infosys Limited is an Indian multinational IT company that provides business consulting, IT and outsourcing services.',
  },
  {
    id: 5, symbol: 'WIPRO', name: 'Wipro Ltd', sector: 'IT',
    price: 512.40, change: -8.60, changePercent: -1.65,
    open: 522.00, high: 524.30, low: 509.80, prevClose: 521.00,
    volume: 5678901, avgVolume: 5123456, marketCap: '2.72L Cr',
    pe: 24.6, eps: 20.8, beta: 0.74, weekHigh52: 594.75, weekLow52: 412.35,
    dividendYield: 0.20, roe: 17.8, debtEquity: 0.16,
    description: 'Wipro Limited is an Indian multinational corporation that provides IT, consulting and business process services.',
  },
  {
    id: 6, symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', sector: 'Banking',
    price: 1087.65, change: 15.80, changePercent: 1.47,
    open: 1075.00, high: 1094.20, low: 1071.35, prevClose: 1071.85,
    volume: 12345678, avgVolume: 11234567, marketCap: '7.66L Cr',
    pe: 18.4, eps: 59.1, beta: 1.15, weekHigh52: 1257.60, weekLow52: 899.35,
    dividendYield: 0.83, roe: 18.2, debtEquity: 7.85,
    description: 'ICICI Bank Limited is an Indian multinational bank and financial services company headquartered in Mumbai.',
  },
  {
    id: 7, symbol: 'AXISBANK', name: 'Axis Bank Ltd', sector: 'Banking',
    price: 1123.85, change: 18.45, changePercent: 1.67,
    open: 1108.00, high: 1131.20, low: 1104.50, prevClose: 1105.40,
    volume: 6789012, avgVolume: 6234567, marketCap: '3.46L Cr',
    pe: 15.2, eps: 73.9, beta: 1.22, weekHigh52: 1339.65, weekLow52: 913.15,
    dividendYield: 0.09, roe: 14.8, debtEquity: 8.92,
    description: 'Axis Bank Limited is the third largest private sector bank in India.',
  },
  {
    id: 8, symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', sector: 'Finance',
    price: 6892.40, change: -89.60, changePercent: -1.28,
    open: 6985.00, high: 7012.30, low: 6873.80, prevClose: 6982.00,
    volume: 1456789, avgVolume: 1345678, marketCap: '4.15L Cr',
    pe: 34.8, eps: 198.1, beta: 1.35, weekHigh52: 8192.00, weekLow52: 6187.80,
    dividendYield: 0.29, roe: 25.4, debtEquity: 4.25,
    description: 'Bajaj Finance Limited is an Indian non-banking financial company.',
  },
  {
    id: 9, symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries', sector: 'Pharma',
    price: 1634.20, change: 28.90, changePercent: 1.80,
    open: 1610.00, high: 1642.50, low: 1605.30, prevClose: 1605.30,
    volume: 3234567, avgVolume: 2987654, marketCap: '3.92L Cr',
    pe: 38.2, eps: 42.8, beta: 0.58, weekHigh52: 1768.20, weekLow52: 1098.00,
    dividendYield: 0.85, roe: 15.6, debtEquity: 0.18,
    description: 'Sun Pharmaceutical Industries is an Indian multinational pharmaceutical company.',
  },
  {
    id: 10, symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd', sector: 'Auto',
    price: 11234.50, change: 156.80, changePercent: 1.42,
    open: 11100.00, high: 11267.80, low: 11087.40, prevClose: 11077.70,
    volume: 876543, avgVolume: 812345, marketCap: '3.39L Cr',
    pe: 29.8, eps: 376.6, beta: 0.82, weekHigh52: 13680.00, weekLow52: 9218.40,
    dividendYield: 0.67, roe: 18.4, debtEquity: 0.01,
    description: 'Maruti Suzuki India Limited is an Indian automobile manufacturer, a subsidiary of Suzuki Motor Corporation.',
  },
  {
    id: 11, symbol: 'TITAN', name: 'Titan Company Ltd', sector: 'Consumer',
    price: 3456.70, change: -45.30, changePercent: -1.29,
    open: 3502.00, high: 3518.90, low: 3441.20, prevClose: 3502.00,
    volume: 1678901, avgVolume: 1523456, marketCap: '3.07L Cr',
    pe: 86.4, eps: 40.0, beta: 0.91, weekHigh52: 3886.00, weekLow52: 2750.00,
    dividendYield: 0.29, roe: 35.8, debtEquity: 0.02,
    description: 'Titan Company Limited is an Indian lifestyle company producing watches, jewelry, and eyewear.',
  },
  {
    id: 12, symbol: 'LTIM', name: 'LTIMindtree Ltd', sector: 'IT',
    price: 5678.90, change: 87.40, changePercent: 1.56,
    open: 5600.00, high: 5712.30, low: 5585.60, prevClose: 5591.50,
    volume: 987654, avgVolume: 912345, marketCap: '1.68L Cr',
    pe: 33.6, eps: 169.0, beta: 0.78, weekHigh52: 7108.90, weekLow52: 4904.10,
    dividendYield: 0.53, roe: 28.9, debtEquity: 0.04,
    description: 'LTIMindtree Limited is an Indian multinational IT services and consulting company.',
  },
];

// Generate chart data for different time periods
function generateChartData(basePrice, points, volatility = 0.02, trend = 0.001) {
  const data = [];
  let price = basePrice * (1 - trend * points / 2);
  for (let i = 0; i < points; i++) {
    const change = price * (Math.random() - 0.48) * volatility;
    price = Math.max(price + change + price * trend, basePrice * 0.5);
    const open = price;
    const high = price * (1 + Math.random() * 0.01);
    const low = price * (1 - Math.random() * 0.01);
    const close = price + price * (Math.random() - 0.5) * 0.005;
    const volume = Math.floor(Math.random() * 1000000 + 500000);
    data.push({ price: parseFloat(price.toFixed(2)), open, high, low, close, volume, index: i });
  }
  return data;
}

function addTimestamps(data, period) {
  const now = new Date();
  return data.map((d, i) => {
    const date = new Date(now);
    if (period === '1D') {
      date.setHours(9, 15, 0, 0);
      date.setMinutes(date.getMinutes() + i * 5);
      return { ...d, time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) };
    } else if (period === '1W') {
      date.setDate(date.getDate() - (data.length - i));
      return { ...d, time: date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) };
    } else if (period === '1M') {
      date.setDate(date.getDate() - (data.length - i));
      return { ...d, time: date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) };
    } else if (period === '3M' || period === '6M') {
      date.setDate(date.getDate() - (data.length - i));
      return { ...d, time: date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) };
    } else {
      date.setMonth(date.getMonth() - (data.length - i));
      return { ...d, time: date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) };
    }
  });
}

export function getChartData(stockId, period) {
  const stock = stocks.find(s => s.id === stockId);
  if (!stock) return [];
  const basePrice = stock.price;
  const configs = {
    '1D': { points: 75, volatility: 0.008 },
    '1W': { points: 5, volatility: 0.02 },
    '1M': { points: 22, volatility: 0.025 },
    '3M': { points: 65, volatility: 0.03 },
    '6M': { points: 125, volatility: 0.035 },
    '1Y': { points: 12, volatility: 0.04 },
  };
  const config = configs[period] || configs['1D'];
  const raw = generateChartData(basePrice, config.points, config.volatility);
  return addTimestamps(raw, period);
}

export function getIndexChartData(period = '1D') {
  const configs = {
    '1D': { points: 75 },
    '1W': { points: 5 },
    '1M': { points: 22 },
    '3M': { points: 65 },
    '6M': { points: 125 },
    '1Y': { points: 12 },
  };
  const config = configs[period] || configs['1D'];
  return addTimestamps(generateChartData(22456, config.points, 0.006), period);
}

export const portfolio = [
  { stockId: 1, symbol: 'RELIANCE', name: 'Reliance Industries Ltd', qty: 10, avgBuy: 2650.00 },
  { stockId: 2, symbol: 'TCS', name: 'Tata Consultancy Services', qty: 5, avgBuy: 3750.00 },
  { stockId: 6, symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', qty: 25, avgBuy: 980.00 },
  { stockId: 9, symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries', qty: 15, avgBuy: 1520.00 },
  { stockId: 10, symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd', qty: 3, avgBuy: 10800.00 },
];

export const defaultWatchlist = [2, 3, 6, 8, 10, 12];

export const orders = [
  { id: 'ORD001', symbol: 'RELIANCE', type: 'BUY', qty: 5, price: 2810.00, status: 'EXECUTED', time: '10:23 AM', date: 'Today' },
  { id: 'ORD002', symbol: 'TCS', type: 'BUY', qty: 2, price: 3920.00, status: 'EXECUTED', time: '11:45 AM', date: 'Today' },
  { id: 'ORD003', symbol: 'WIPRO', type: 'SELL', qty: 10, price: 525.00, status: 'EXECUTED', time: '02:15 PM', date: 'Today' },
  { id: 'ORD004', symbol: 'ICICIBANK', type: 'BUY', qty: 8, price: 1095.00, status: 'PENDING', time: '03:28 PM', date: 'Today' },
  { id: 'ORD005', symbol: 'BAJFINANCE', type: 'SELL', qty: 3, price: 6950.00, status: 'CANCELLED', time: '09:30 AM', date: 'Yesterday' },
  { id: 'ORD006', symbol: 'HDFCBANK', type: 'BUY', qty: 12, price: 1640.00, status: 'EXECUTED', time: '01:15 PM', date: 'Yesterday' },
  { id: 'ORD007', symbol: 'INFY', type: 'BUY', qty: 4, price: 1760.00, status: 'EXECUTED', time: '10:05 AM', date: '1 Mar' },
  { id: 'ORD008', symbol: 'MARUTI', type: 'BUY', qty: 1, price: 10800.00, status: 'EXECUTED', time: '11:30 AM', date: '28 Feb' },
];

export const news = [
  { id: 1, title: 'Reliance Industries posts record quarterly profit, beats estimates', source: 'Economic Times', time: '2h ago', category: 'Earnings', symbol: 'RELIANCE' },
  { id: 2, title: 'RBI keeps repo rate unchanged at 6.5%, focuses on inflation', source: 'Business Standard', time: '3h ago', category: 'Economy', symbol: null },
  { id: 3, title: 'TCS wins $500M deal from European bank, shares surge', source: 'Mint', time: '4h ago', category: 'Deal', symbol: 'TCS' },
  { id: 4, title: 'HDFC Bank\'s credit growth slowdown to continue in Q4: Analysts', source: 'CNBC TV18', time: '5h ago', category: 'Banking', symbol: 'HDFCBANK' },
  { id: 5, title: 'Nifty hits fresh 2-week high; IT, auto stocks lead rally', source: 'Moneycontrol', time: '6h ago', category: 'Market', symbol: null },
  { id: 6, title: 'Sun Pharma gets USFDA approval for generic drug', source: 'Bloomberg Quint', time: '7h ago', category: 'Pharma', symbol: 'SUNPHARMA' },
];

export const sectorPerformance = [
  { sector: 'IT', change: 1.24, color: '#00d09c' },
  { sector: 'Auto', change: 0.98, color: '#00d09c' },
  { sector: 'Pharma', change: 0.87, color: '#00d09c' },
  { sector: 'Energy', change: 0.65, color: '#00d09c' },
  { sector: 'Finance', change: 0.32, color: '#00d09c' },
  { sector: 'Consumer', change: -0.45, color: '#ef4444' },
  { sector: 'Banking', change: -0.61, color: '#ef4444' },
  { sector: 'Realty', change: -1.23, color: '#ef4444' },
];
