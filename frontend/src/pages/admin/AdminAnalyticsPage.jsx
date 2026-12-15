import React, { useState } from "react";
import DashboardShell from "../../components/dashboard/DashboardShell";
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Users,
  Clock,
  Cpu,
  BarChart2,
  Calendar,
  CheckCircle2,
  Layers
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

const MONTHLY_GTV_DATA = [
  { month: "Jan", gtv: 24.5, orders: 120 },
  { month: "Feb", gtv: 28.2, orders: 145 },
  { month: "Mar", gtv: 32.1, orders: 168 },
  { month: "Apr", gtv: 36.8, orders: 195 },
  { month: "May", gtv: 41.2, orders: 210 },
  { month: "Jun", gtv: 48.2, orders: 248 },
];

const CATEGORY_DISTRIBUTION = [
  { name: "Motors & Drives", value: 38, color: "#ff4d26" },
  { name: "CNC Machining", value: 26, color: "#0284c7" },
  { name: "Hydraulic Systems", value: 18, color: "#10b981" },
  { name: "Power & Automation", value: 12, color: "#f59e0b" },
  { name: "Pumps & Valves", value: 6, color: "#8b5cf6" },
];

function AdminAnalyticsPage() {
  const [timeRange, setTimeRange] = useState("6M");

  return (
    <DashboardShell role="admin" activeNav="/admin/analytics" title="Marketplace Telemetry & Analytics">
      <div className="space-y-6">
        {/* KPI Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Gross Transaction Volume</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <strong className="text-2xl font-black text-slate-900 tracking-tight">₹48.2 Lakhs</strong>
            <small className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <span>+24.6%</span>
              <span className="text-slate-400 font-normal">vs previous month</span>
            </small>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Procurement Orders</span>
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <strong className="text-2xl font-black text-slate-900 tracking-tight">248 POs</strong>
            <small className="text-xs text-sky-600 font-semibold flex items-center gap-1 mt-1">
              <span>98.2%</span>
              <span className="text-slate-400 font-normal">fulfillment SLA</span>
            </small>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Avg. Review Velocity</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <strong className="text-2xl font-black text-slate-900 tracking-tight">1.8 Days</strong>
            <small className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Down from 3.4 days</span>
            </small>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">AI Spec Matching Score</span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Cpu className="w-4 h-4" />
              </div>
            </div>
            <strong className="text-2xl font-black text-slate-900 tracking-tight">94.8%</strong>
            <small className="text-xs text-purple-600 font-semibold flex items-center gap-1 mt-1">
              <span>12k+ SKUs</span>
              <span className="text-slate-400 font-normal">cross-indexed</span>
            </small>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main GTV Growth Chart */}
          <div className="lg:col-span-8 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">Procurement GTV &amp; Order Volume</h3>
                <p className="text-xs text-slate-500">Gross Transaction Value (₹ Lakhs) and allocated orders</p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                {["1M", "3M", "6M", "1Y"].map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setTimeRange(period)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      timeRange === period
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={MONTHLY_GTV_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gtvGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff4d26" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#ff4d26" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#1e293b",
                      borderRadius: "12px",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [`₹${value} Lakhs`, "Monthly GTV"]}
                  />
                  <Area type="monotone" dataKey="gtv" stroke="#ff4d26" strokeWidth={2.5} fillOpacity={1} fill="url(#gtvGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution Donut */}
          <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
            <h3 className="text-base font-bold text-slate-900 mb-1">Catalog Demand Share</h3>
            <p className="text-xs text-slate-500 mb-4">Volume breakdown across equipment sectors</p>

            <div className="h-48 w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CATEGORY_DISTRIBUTION}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {CATEGORY_DISTRIBUTION.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#1e293b",
                      borderRadius: "8px",
                      color: "#fff",
                      fontSize: "11px",
                    }}
                    formatter={(value) => [`${value}%`, "Demand Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 pt-4 border-t border-slate-100">
              {CATEGORY_DISTRIBUTION.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-slate-600 font-medium">{cat.name}</span>
                  </div>
                  <span className="font-bold text-slate-900">{cat.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export default AdminAnalyticsPage;
