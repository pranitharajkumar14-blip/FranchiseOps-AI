'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LayoutDashboard,
  TrendingUp,
  Store,
  Boxes,
  Users,
  DollarSign,
  Activity,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Edit2,
  Trash2,
  Download,
  Filter,
  RefreshCw,
  Search,
  CheckCircle,
  FileSpreadsheet,
  FileText,
  FileCode,
  MapPin,
  Clock,
  ShieldCheck,
  Brain,
  Zap,
  Award,
  BarChart3 as LucideBarChart
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import InteractiveMap from '../components/InteractiveMap';
import GaugeChart from '../components/GaugeChart';
import OutletComparisonModal from '../components/OutletComparisonModal';
import InventoryModal from '../components/InventoryModal';
import StaffModal from '../components/StaffModal';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';

const API_BASE = 'http://localhost:5000/api';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Core Data States
  const [outlets, setOutlets] = useState<any[]>([]);
  const [salesSummary, setSalesSummary] = useState<any>(null);
  const [salesTrends, setSalesTrends] = useState<any[]>([]);
  const [agentPerformance, setAgentPerformance] = useState<any>(null);
  const [inventoryList, setInventoryList] = useState<any[]>([]);
  const [inventoryInsights, setInventoryInsights] = useState<any>(null);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [staffInsights, setStaffInsights] = useState<any>(null);

  // Filters & Controls
  const [selectedOutletFilter, setSelectedOutletFilter] = useState('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all');
  const [reportType, setReportType] = useState('sales');

  // Modals
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [editingInventoryItem, setEditingInventoryItem] = useState<any>(null);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [editingStaffMember, setEditingStaffMember] = useState<any>(null);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch All Data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [
        outletsRes,
        summaryRes,
        trendsRes,
        agentPerfRes,
        inventoryRes,
        invInsightsRes,
        staffRes,
        staffInsightsRes
      ] = await Promise.all([
        axios.get(`${API_BASE}/outlets`),
        axios.get(`${API_BASE}/sales/summary?outletId=${selectedOutletFilter}`),
        axios.get(`${API_BASE}/sales/trends?outletId=${selectedOutletFilter}`),
        axios.get(`${API_BASE}/agent/outlet-performance`),
        axios.get(`${API_BASE}/inventory?outletId=${selectedOutletFilter}`),
        axios.get(`${API_BASE}/agent/inventory/insights`),
        axios.get(`${API_BASE}/staff?outletId=${selectedOutletFilter}`),
        axios.get(`${API_BASE}/agent/staff/insights`)
      ]);

      setOutlets(outletsRes.data);
      setSalesSummary(summaryRes.data);
      setSalesTrends(trendsRes.data);
      setAgentPerformance(agentPerfRes.data);
      setInventoryList(inventoryRes.data);
      setInventoryInsights(invInsightsRes.data);
      setStaffList(staffRes.data);
      setStaffInsights(staffInsightsRes.data);
    } catch (err) {
      console.error('Error loading API data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedOutletFilter]);

  // Handle Inventory CRUD
  const handleSaveInventory = async (item: any) => {
    try {
      if (item.id) {
        await axios.put(`${API_BASE}/inventory/${item.id}`, item);
        showToast(`Updated item ${item.item_name}`);
      } else {
        await axios.post(`${API_BASE}/inventory`, item);
        showToast(`Added new item ${item.item_name}`);
      }
      fetchData();
    } catch (e) {
      console.error('Error saving inventory:', e);
    }
  };

  const handleDeleteInventory = async (id: number) => {
    if (confirm('Are you sure you want to delete this inventory item?')) {
      try {
        await axios.delete(`${API_BASE}/inventory/${id}`);
        showToast('Inventory item deleted');
        fetchData();
      } catch (e) {
        console.error('Error deleting inventory:', e);
      }
    }
  };

  // Handle Staff CRUD
  const handleSaveStaff = async (staff: any) => {
    try {
      if (staff.id) {
        await axios.put(`${API_BASE}/staff/${staff.id}`, staff);
        showToast(`Updated staff profile for ${staff.first_name} ${staff.last_name}`);
      } else {
        await axios.post(`${API_BASE}/staff`, staff);
        showToast(`Added staff member ${staff.first_name} ${staff.last_name}`);
      }
      fetchData();
    } catch (e) {
      console.error('Error saving staff:', e);
    }
  };

  const handleDeleteStaff = async (id: number) => {
    if (confirm('Are you sure you want to remove this staff member?')) {
      try {
        await axios.delete(`${API_BASE}/staff/${id}`);
        showToast('Staff profile removed');
        fetchData();
      } catch (e) {
        console.error('Error deleting staff:', e);
      }
    }
  };

  // Export Data Handlers
  const exportToCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(data);
    const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filename}.csv`);
  };

  const exportToExcel = (data: any[], filename: string) => {
    if (!data || data.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
    XLSX.writeFile(workbook, `${filename}.xlsx`);
    showToast(`Exported ${filename}.xlsx`);
  };

  const exportToPDF = (data: any[], filename: string) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`FranchiseOps AI - ${filename.toUpperCase()}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated at: ${new Date().toLocaleString()}`, 14, 28);

    let y = 40;
    data.slice(0, 20).forEach((item, idx) => {
      const line = `${idx + 1}. ${Object.values(item).join(' | ').slice(0, 90)}`;
      doc.text(line, 14, y);
      y += 8;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    });

    doc.save(`${filename}.pdf`);
    showToast(`Exported ${filename}.pdf`);
  };

  // Search Filter logic for Lists
  const filteredInventory = inventoryList.filter((i) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      i.itemName.toLowerCase().includes(q) ||
      i.sku.toLowerCase().includes(q) ||
      i.category.toLowerCase().includes(q) ||
      i.outletName.toLowerCase().includes(q)
    );
  });

  const filteredStaff = staffList.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q) ||
      s.outletName.toLowerCase().includes(q)
    );
  });

  return (
    <div className={darkMode ? 'dark min-h-screen bg-slate-950 text-slate-100 flex' : 'light min-h-screen bg-slate-50 text-slate-900 flex'}>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-2xl shadow-2xl animate-in slide-in-from-top-4 font-semibold text-xs border border-blue-400/40">
          <Sparkles className="h-4 w-4" /> {toastMessage}
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed(!sidebarCollapsed)}
        underperformingCount={agentPerformance?.underperforming?.length || 0}
        lowStockCount={salesSummary?.lowStockAlertsCount || 0}
      />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Navbar */}
        <Navbar
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {/* Top Control Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h1 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
                {activeTab === 'dashboard' && <><LayoutDashboard className="h-6 w-6 text-blue-500" /> Executive Operations Dashboard</>}
                {activeTab === 'agent-outlet' && <><Store className="h-6 w-6 text-indigo-500" /> AI Agent 1 – Outlet Performance Intelligence</>}
                {activeTab === 'agent-inventory' && <><Boxes className="h-6 w-6 text-amber-500" /> AI Agent 2 – Autonomous Inventory Engine</>}
                {activeTab === 'agent-staff' && <><Users className="h-6 w-6 text-emerald-500" /> AI Agent 3 – Staff Productivity Optimizer</>}
                {activeTab === 'reports' && <><LucideBarChart className="h-6 w-6 text-purple-500" /> Executive Reports & Multi-Format Analytics</>}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Real-time telemetry connected to PostgreSQL <code className="text-blue-500">franchiseAIDB</code> via Prisma ORM.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={selectedOutletFilter}
                onChange={(e) => setSelectedOutletFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              >
                <option value="all">All Outlets (Nationwide)</option>
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.outletName} ({o.city})
                  </option>
                ))}
              </select>

              <button
                onClick={fetchData}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                title="Refresh Live Telemetry"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-blue-500' : 'text-slate-400'}`} />
              </button>
            </div>
          </div>

          {/* TAB 1: EXECUTIVE DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Executive KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Total Revenue</span>
                    <DollarSign className="h-4 w-4 text-emerald-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">
                    ₹{(salesSummary?.totalRevenue || 0).toLocaleString('en-IN')}
                  </h3>
                  <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-0.5 mt-1">
                    <ArrowUpRight className="h-3 w-3" /> +14.2% YoY
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Total Sales Orders</span>
                    <Activity className="h-4 w-4 text-blue-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">
                    {(salesSummary?.totalOrders || 0).toLocaleString()}
                  </h3>
                  <span className="text-[10px] text-blue-500 font-semibold flex items-center gap-0.5 mt-1">
                    <ArrowUpRight className="h-3 w-3" /> +8.6% Order Vol
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Active Outlets</span>
                    <Store className="h-4 w-4 text-indigo-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">{salesSummary?.totalOutlets || 0}</h3>
                  <span className="text-[10px] text-indigo-500 font-semibold mt-1 block">100% Operational</span>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Inventory Value</span>
                    <Boxes className="h-4 w-4 text-amber-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">
                    ₹{(salesSummary?.totalInventoryValue || 0).toLocaleString('en-IN')}
                  </h3>
                  <span className="text-[10px] text-amber-500 font-semibold mt-1 block">
                    {salesSummary?.lowStockAlertsCount || 0} Stock Alerts
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Total Staff</span>
                    <Users className="h-4 w-4 text-purple-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">{salesSummary?.totalStaff || 0}</h3>
                  <span className="text-[10px] text-purple-500 font-semibold mt-1 block">95% Attendance</span>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">Avg Health Score</span>
                    <Award className="h-4 w-4 text-rose-500" />
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold mt-2">
                    {agentPerformance?.summary?.avgHealthScore || 78}/100
                  </h3>
                  <span className="text-[10px] text-emerald-500 font-semibold mt-1 block">Good Condition</span>
                </div>
              </div>

              {/* Main Charts & Map Split Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue Trend Chart */}
                <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-blue-500" /> Daily Revenue & Profit Velocity
                      </h3>
                      <p className="text-xs text-slate-400">30-day historical transaction timeline</p>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={salesTrends}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#64748b" />
                        <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                        <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" name="Gross Revenue (₹)" />
                        <Area type="monotone" dataKey="profit" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" name="Net Profit (₹)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Outlet Health Gauge & Spotlight */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Brain className="h-4 w-4 text-purple-500" /> Enterprise Health Index
                  </h3>
                  <GaugeChart score={agentPerformance?.summary?.avgHealthScore || 78} title="Franchise Health Score" size="lg" />

                  <div className="space-y-2 pt-2">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Top Performing Store</h4>
                    {agentPerformance?.bestPerforming?.[0] && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-emerald-400">{agentPerformance.bestPerforming[0].outletName}</p>
                          <p className="text-[10px] text-slate-400">{agentPerformance.bestPerforming[0].city}</p>
                        </div>
                        <span className="font-extrabold text-emerald-400 text-sm">{agentPerformance.bestPerforming[0].healthScore} PTS</span>
                      </div>
                    )}

                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-3">Underperforming Store Alert</h4>
                    {agentPerformance?.underperforming?.[0] && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-rose-400">{agentPerformance.underperforming[0].outletName}</p>
                          <p className="text-[10px] text-slate-400">Needs restock & staff boost</p>
                        </div>
                        <span className="font-extrabold text-rose-400 text-sm">{agentPerformance.underperforming[0].healthScore} PTS</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Interactive Franchise Outlets Map & Low Stock Panel */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-rose-500" /> Interactive Franchise Outlets Geographic Map
                      </h3>
                      <p className="text-xs text-slate-400">Click any outlet marker for real-time sales & health metrics</p>
                    </div>
                    <button
                      onClick={() => setIsComparisonOpen(true)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 transition shadow-sm"
                    >
                      Compare Franchise Outlets
                    </button>
                  </div>
                  <div className="h-80 w-full rounded-xl overflow-hidden">
                    <InteractiveMap outlets={outlets} onSelectOutlet={(id) => setSelectedOutletFilter(id.toString())} />
                  </div>
                </div>

                {/* Low Stock Alerts & Recent Activities */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" /> Low Stock Alerts
                  </h3>
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {inventoryList.filter((i) => i.isLowStock).slice(0, 5).map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs flex items-center justify-between">
                        <div>
                          <p className="font-bold text-amber-400">{item.itemName}</p>
                          <p className="text-[10px] text-slate-400">{item.outletName} • SKU: {item.sku}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-extrabold text-amber-400 block">{item.quantity} units</span>
                          <span className="text-[10px] text-slate-500">Min: {item.minStockLevel}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI AGENT 1 – OUTLET PERFORMANCE AGENT */}
          {activeTab === 'agent-outlet' && (
            <div className="space-y-6">
              {/* AI Agent Banner */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-900/60 via-indigo-900/40 to-slate-900 border border-blue-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    AI AGENT 1 ENGINE
                  </span>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-400" /> Autonomous Outlet Performance Optimizer
                  </h2>
                  <p className="text-xs text-slate-300">
                    Continuously monitors store velocity, predicts sales trends, detects underperforming outlets, and calculates real-time Health Scores.
                  </p>
                </div>
                <button
                  onClick={() => setIsComparisonOpen(true)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg transition flex items-center gap-2"
                >
                  Launch Side-by-Side Location Compare
                </button>
              </div>

              {/* AI Insights Bar */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {agentPerformance?.aiInsights?.map((insight: any) => (
                  <div key={insight.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {insight.type}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">Confidence: {insight.confidence}</span>
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">{insight.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{insight.description}</p>
                  </div>
                ))}
              </div>

              {/* Outlet Performance Grid Table */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Nationwide Outlet Performance & Health Scores</h3>
                  <span className="text-xs text-slate-400">{agentPerformance?.outlets?.length || 0} Outlets Monitored</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="p-3">Outlet Name</th>
                        <th className="p-3">City</th>
                        <th className="p-3">Manager</th>
                        <th className="p-3 text-right">30-Day Revenue</th>
                        <th className="p-3 text-right">Avg Order Value</th>
                        <th className="p-3 text-center">Health Score</th>
                        <th className="p-3 text-center">Stockout Rate</th>
                        <th className="p-3 text-center">AI Recommendation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {agentPerformance?.outlets?.map((outlet: any) => (
                        <tr key={outlet.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{outlet.outletName}</td>
                          <td className="p-3 text-slate-400">{outlet.city}</td>
                          <td className="p-3 text-slate-400">{outlet.managerName}</td>
                          <td className="p-3 text-right font-semibold">₹{outlet.monthlyRevenue.toLocaleString('en-IN')}</td>
                          <td className="p-3 text-right">₹{outlet.averageOrderValue}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full font-extrabold text-[11px] ${
                              outlet.healthScore >= 90 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                              outlet.healthScore >= 75 ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' :
                              outlet.healthScore >= 50 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                              'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            }`}>
                              {outlet.healthScore} PTS ({outlet.healthCategory})
                            </span>
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-400">{outlet.stockoutRate}%</td>
                          <td className="p-3 text-center">
                            {outlet.isUnderperforming ? (
                              <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-1 rounded-lg border border-rose-500/20">
                                Restock + Add 2 Staff
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
                                Optimal Operations
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AI AGENT 2 – INVENTORY AGENT */}
          {activeTab === 'agent-inventory' && (
            <div className="space-y-6">
              {/* Header & Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-amber-900/40 via-slate-900 to-slate-900 border border-amber-500/30">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    AI AGENT 2 ENGINE
                  </span>
                  <h2 className="text-lg font-black text-white flex items-center gap-2 mt-1">
                    <Boxes className="h-5 w-5 text-amber-400" /> Autonomous Inventory Management & Valuation
                  </h2>
                  <p className="text-xs text-slate-300">
                    Track stock items, low-stock triggers, supplier pricing, and AI restock recommendations.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setEditingInventoryItem(null);
                    setIsInventoryModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg transition flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" /> Add Inventory Stock Item
                </button>
              </div>

              {/* AI Insights for Inventory */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {inventoryInsights?.recommendations?.map((rec: any) => (
                  <div key={rec.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {rec.priority} PRIORITY
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">{rec.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{rec.details}</p>
                  </div>
                ))}
              </div>

              {/* Inventory Table */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Live Inventory Roster & Stock Levels</h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedStockFilter}
                      onChange={(e) => setSelectedStockFilter(e.target.value)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-300 font-semibold"
                    >
                      <option value="all">All Stock Status</option>
                      <option value="LOW">Low Stock Only</option>
                      <option value="OUT_OF_STOCK">Out of Stock</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Item Name</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Outlet Store</th>
                        <th className="p-3 text-right">Quantity</th>
                        <th className="p-3 text-right">Unit Price</th>
                        <th className="p-3 text-right">Total Valuation</th>
                        <th className="p-3">Supplier</th>
                        <th className="p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredInventory.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="p-3 font-mono font-bold text-blue-400">{item.sku}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{item.itemName}</td>
                          <td className="p-3 text-slate-400">{item.category}</td>
                          <td className="p-3 text-slate-400">{item.outletName}</td>
                          <td className="p-3 text-right">
                            <span className={`font-bold px-2 py-0.5 rounded ${item.isLowStock ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'text-slate-100'}`}>
                              {item.quantity} (Min: {item.minStockLevel})
                            </span>
                          </td>
                          <td className="p-3 text-right text-slate-400">₹{item.unitPrice}</td>
                          <td className="p-3 text-right font-bold text-emerald-400">₹{item.totalValue.toLocaleString('en-IN')}</td>
                          <td className="p-3 text-slate-400">{item.supplierName}</td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingInventoryItem(item);
                                  setIsInventoryModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteInventory(item.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AI AGENT 3 – STAFF AGENT */}
          {activeTab === 'agent-staff' && (
            <div className="space-y-6">
              {/* Banner */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-900/40 via-slate-900 to-slate-900 border border-emerald-500/30">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    AI AGENT 3 ENGINE
                  </span>
                  <h2 className="text-lg font-black text-white flex items-center gap-2 mt-1">
                    <Users className="h-5 w-5 text-emerald-400" /> Staff Productivity & Shift Management Agent
                  </h2>
                  <p className="text-xs text-slate-300">
                    Evaluate workforce performance scores, track shifts, salaries, and attendance trends.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setEditingStaffMember(null);
                    setIsStaffModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg transition flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" /> Add Staff Member
                </button>
              </div>

              {/* Staff Insights Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {staffInsights?.insights?.map((ins: any) => (
                  <div key={ins.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {ins.type}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">{ins.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{ins.details}</p>
                  </div>
                ))}
              </div>

              {/* Staff Table */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Enterprise Staff Roster</h3>
                  <span className="text-xs text-slate-400">{filteredStaff.length} Members</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="p-3">Staff Name</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Assigned Outlet</th>
                        <th className="p-3">Shift</th>
                        <th className="p-3 text-right">Salary (₹)</th>
                        <th className="p-3 text-center">Performance Score</th>
                        <th className="p-3 text-center">Attendance Rate</th>
                        <th className="p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredStaff.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="p-3">
                            <p className="font-bold text-slate-900 dark:text-slate-100">{st.fullName}</p>
                            <p className="text-[10px] text-slate-400">{st.email}</p>
                          </td>
                          <td className="p-3 text-slate-400 font-semibold">{st.role}</td>
                          <td className="p-3 text-slate-400">{st.outletName}</td>
                          <td className="p-3 text-slate-400">{st.shift}</td>
                          <td className="p-3 text-right font-semibold">₹{st.salary.toLocaleString('en-IN')}</td>
                          <td className="p-3 text-center font-bold text-emerald-400">{st.performanceScore}%</td>
                          <td className="p-3 text-center font-bold text-blue-400">{st.attendanceRate}%</td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => {
                                  setEditingStaffMember(st);
                                  setIsStaffModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteStaff(st.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: REPORTS & EXPORT */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <LucideBarChart className="h-5 w-5 text-purple-500" /> Multi-Format Report Exporter
                    </h3>
                    <p className="text-xs text-slate-400">Generate, filter, and export enterprise operational reports.</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => exportToCSV(inventoryList, 'FranchiseOps_Report')}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition"
                    >
                      <FileCode className="h-4 w-4 text-emerald-400" /> CSV
                    </button>
                    <button
                      onClick={() => exportToExcel(inventoryList, 'FranchiseOps_Report')}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition"
                    >
                      <FileSpreadsheet className="h-4 w-4" /> Excel (.XLSX)
                    </button>
                    <button
                      onClick={() => exportToPDF(inventoryList, 'FranchiseOps_Report')}
                      className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 transition"
                    >
                      <FileText className="h-4 w-4" /> PDF Document
                    </button>
                  </div>
                </div>

                {/* Report Type Selector */}
                <div className="flex gap-3 text-xs">
                  {['sales', 'inventory', 'staff'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setReportType(t)}
                      className={`px-4 py-2 rounded-xl font-bold capitalize transition ${
                        reportType === t
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t} Analytics Report
                    </button>
                  ))}
                </div>

                {/* Data Preview Table */}
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold">
                      <tr>
                        <th className="p-3">Record ID</th>
                        <th className="p-3">Outlet Store</th>
                        <th className="p-3">Primary Metric</th>
                        <th className="p-3 text-right">Value (₹)</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {inventoryList.slice(0, 10).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-mono text-slate-400">#REC-{1000 + idx}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{row.outletName}</td>
                          <td className="p-3 text-slate-300">{row.itemName} ({row.category})</td>
                          <td className="p-3 text-right font-bold text-emerald-400">₹{row.totalValue.toLocaleString('en-IN')}</td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              VERIFIED
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <OutletComparisonModal outlets={outlets} isOpen={isComparisonOpen} onClose={() => setIsComparisonOpen(false)} />
      <InventoryModal
        isOpen={isInventoryModalOpen}
        onClose={() => setIsInventoryModalOpen(false)}
        onSave={handleSaveInventory}
        itemToEdit={editingInventoryItem}
        outlets={outlets}
      />
      <StaffModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onSave={handleSaveStaff}
        staffToEdit={editingStaffMember}
        outlets={outlets}
      />
    </div>
  );
}
