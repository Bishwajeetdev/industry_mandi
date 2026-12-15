import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import ConfirmationModal from "../common/ConfirmationModal";

import {
  LayoutDashboard,
  Box,
  Tag,
  GitFork,
  Store,
  Users,
  Truck,
  SlidersHorizontal,
  Search,
  ShoppingCart,
  Heart,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  ChevronDown,
  User,
  MapPin,
  CreditCard,
  Shield,
  ArrowUpRight,
  ExternalLink
} from "lucide-react";

export function DashboardShell({ children, role, activeNav, title, actions }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [accountMenuAnchor, setAccountMenuAnchor] = useState("");

  const currentRole = role || user?.role || "buyer";

  // Role-specific navigation items mapped to Lucide icons
  const navItems = {
    admin: [
      { section: "Main Control" },
      { to: "/admin", label: "Dashboard Overview", icon: LayoutDashboard },
      { to: "/admin/analytics", label: "Analytics", icon: SlidersHorizontal },
      { to: "/admin/ai", label: "AI Recommendations", icon: GitFork },
      { section: "Inventory & Catalog" },
      { to: "/admin/products", label: "Catalog Products", icon: Box },
      { to: "/admin/offers", label: "Vendor Offers", icon: Tag },
      { to: "/admin/pairings", label: "Product Pairings", icon: GitFork },
      { section: "Partners & Users" },
      { to: "/admin/vendors", label: "Suppliers & OEMs", icon: Store },
      { to: "/admin/users", label: "Users & Teams", icon: Users },
      { to: "/admin/reviews", label: "Product Reviews", icon: Shield },
      { to: "/admin/orders", label: "Marketplace Orders", icon: Truck },
    ],
    vendor: [
      { section: "Vendor Operations" },
      { to: "/vendor", label: "Vendor Dashboard", icon: LayoutDashboard },
      { section: "Catalog Management" },
      { to: "/vendor/products", label: "Listed Machinery", icon: Box },
      { to: "/vendor/offers", label: "Active Offers & Pricing", icon: Tag },
      { to: "/vendor/pairing", label: "Catalog Pairing", icon: GitFork },
      { to: "/vendor/store", label: "My Store", icon: Store },
      { section: "Fulfillment" },
      { to: "/vendor/orders", label: "Purchase Orders", icon: Truck },
    ],
    buyer: [
      { section: "Buyer Desk" },
      { to: "/dashboard/buyer", label: "Buyer Dashboard", icon: LayoutDashboard },
      { to: "/buyer/account?section=orders", label: "My Purchase Orders", icon: Truck, sectionKey: "orders" },
      { section: "Industrial Procurement" },
      { to: "/products", label: "Machinery Catalog", icon: Box },
      { to: "/compare", label: "SpecMatrix Compare", icon: SlidersHorizontal },
      { to: "/price-finder", label: "Price Finder Benchmarking", icon: Search },
      { to: "/wishlist", label: "Wishlist", icon: Heart },
      { to: "/buyer/account?section=requests", label: "Product Requests", icon: Box, sectionKey: "requests" },
      { to: "/cart", label: "Active Cart", icon: ShoppingCart },
    ],
  }[currentRole] || [];

  const buyerSection = new URLSearchParams(location.search).get("section") || "profile";
  const buyerAccountMenuItems = [
    { key: "profile", label: "Buyer Profile", icon: User },
    { key: "addresses", label: "Delivery Addresses", icon: MapPin },
    { key: "payments", label: "Billing & Credentials", icon: CreditCard },
    { key: "notifications", label: "Alerts & Notifications", icon: Bell },
    { key: "security", label: "Security & Access", icon: Shield },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchVal.trim()) {
      navigate(`/products?q=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  const roleColors = {
    admin: "bg-purple-500/10 text-north-orange-deep border-purple-500/30",
    vendor: "bg-amber-500/10 text-north-orange-deep border-amber-500/30",
    buyer: "bg-sky-500/10 text-north-orange-deep border-sky-500/30",
  };

  return (
    <div className="min-h-screen bg-north-bg text-slate-800 flex flex-col antialiased">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-1 relative overflow-hidden">
        {/* Modern Responsive Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-north-charcoal border-r border-slate-800/90 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto ${
            sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          }`}
        >
          {/* Sidebar Header Brand */}
          <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5 text-decoration-none group">
              <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center p-1 group-hover:border-north-orange-deep transition-colors">
                {currentRole === "vendor" && user?.profile?.logo ? (
                  <img
                    src={user.profile.logo}
                    alt={user.name || "Vendor"}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <img src="/favicon.png" alt="Industry Mandi" className="w-full h-full object-contain" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
                  INDUSTRY MANDI
                </span>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                  {currentRole} WORKSPACE
                </span>
              </div>
            </Link>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sidebar Navigation */}
          <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
            {navItems.map((item, idx) => {
              if (item.section) {
                return (
                  <div
                    key={idx}
                    className="px-3 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400"
                  >
                    {item.section}
                  </div>
                );
              }

              const Icon = item.icon;
              const isActive =
                (currentRole === "buyer" &&
                  item.sectionKey === buyerSection &&
                  location.pathname === "/buyer/account") ||
                activeNav === item.to ||
                (location.pathname === item.to && !item.sectionKey) ||
                (item.to !== "/admin" &&
                  item.to !== "/vendor" &&
                  item.to !== "/dashboard/buyer" &&
                  item.to !== "/account" &&
                  location.pathname.startsWith(item.to));

              return (
                <Link
                  key={idx}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all text-decoration-none group ${
                    isActive
                      ? "bg-north-orange-deep text-white font-semibold shadow-xs"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? "text-white" : "text-slate-400 group-hover:text-amber-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Footer (Settings & Logout) */}
          <div className="p-3 border-t border-slate-800/80 space-y-1 bg-north-ink">
            {currentRole === "buyer" ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setAccountMenuAnchor((prev) => (prev === "sidebar" ? "" : "sidebar"))
                  }
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>Account Settings</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      accountMenuAnchor === "sidebar" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountMenuAnchor === "sidebar" && (
                  <div className="mt-1 p-1 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                    {buyerAccountMenuItems.map(({ key, label, icon: SIcon }) => (
                      <Link
                        key={key}
                        to={`/buyer/account?section=${key}`}
                        onClick={() => {
                          setAccountMenuAnchor("");
                          setSidebarOpen(false);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-decoration-none ${
                          buyerSection === key && location.pathname === "/buyer/account"
                            ? "bg-slate-800 text-amber-400 font-medium"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                        }`}
                      >
                        <SIcon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                to={currentRole === "vendor" ? "/vendor/settings" : "/admin/settings"}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-colors text-decoration-none"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Console Settings</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Topbar Header */}
          <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Toggle menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <form onSubmit={handleSearchSubmit} className="relative hidden sm:block max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search catalog, orders, SKUs..."
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  className="w-64 sm:w-80 h-9 pl-9 pr-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep transition-all"
                />
              </form>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Back to Marketplace Link */}
              <Link
                to="/products"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors text-decoration-none border border-slate-200"
              >
                <span>Marketplace</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </Link>

              {/* Admin Notifications */}
              {currentRole === "admin" && (
                <Link
                  to="/admin/notifications"
                  className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4.5 h-4.5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-north-orange-deep" />
                </Link>
              )}

              {/* User Avatar & Role Tag */}
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-slate-900 leading-tight">
                    {user?.name || "Workspace User"}
                  </div>
                  <span
                    className={`inline-block text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded border ${
                      roleColors[currentRole] || "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {currentRole}
                  </span>
                </div>

                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-xs border border-slate-700">
                  {user?.name
                    ? user.name
                        .split(" ")
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()
                    : "U"}
                </div>
              </div>
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {title && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    {title}
                  </h1>
                </div>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmLogout}
        title="Confirm logout"
        message="Are you sure you want to log out of your Industry Mandi session?"
        confirmText="Log out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </div>
  );
}

export default DashboardShell;
