import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { api } from "../../api/api";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPath } from "../../utils/helpers";
import { Logo } from "../../marketplace/System";
import ConfirmationModal from "./ConfirmationModal";
import {
  Search,
  Heart,
  ShoppingCart,
  SlidersHorizontal,
  X,
  Menu,
  LogIn,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Building2,
  PhoneCall,
  Compass,
  ArrowRight,
  Eye,
  EyeOff,
  UserCheck
} from "lucide-react";

function Header() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(null);
  const [signInForm, setSignInForm] = useState({ email: "", password: "" });
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const searchInputRef = useRef(null);
  const dash = getDashboardPath(user?.role);

  useEffect(() => { setMenuOpen(false); }, [location.key]);
  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") { setMenuOpen(false); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        requestAnimationFrame(() => {
          const input = [...document.querySelectorAll(".im-header nav input")].find(node=>node.offsetWidth);
          input?.focus();
          input?.select();
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Sync Cart Count
  useEffect(() => {
    const loadCartCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("cart") || "[]");
        const count = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        setCartCount(count);
      } catch {
        setCartCount(0);
      }
    };
    loadCartCount();
    window.addEventListener("cart-updated", loadCartCount);
    return () => window.removeEventListener("cart-updated", loadCartCount);
  }, []);

  // Sync Compare Count
  useEffect(() => {
    const loadCompareCount = () => {
      try {
        const list = JSON.parse(localStorage.getItem("compareProducts") || "[]");
        setCompareCount(list.length);
      } catch {
        setCompareCount(0);
      }
    };
    loadCompareCount();
    window.addEventListener("compare-updated", loadCompareCount);
    return () => window.removeEventListener("compare-updated", loadCompareCount);
  }, []);

  // Sync Wishlist Count
  useEffect(() => {
    if (user?.role === "buyer") {
      const loadWishlistCount = () =>
        api
          .get("/buyer/wishlist")
          .then((response) => {
            const items = Array.isArray(response.data?.data) ? response.data.data : [];
            setWishlistCount(items.length);
            try {
              localStorage.setItem("wishlist", JSON.stringify(items));
            } catch {}
          })
          .catch(() => setWishlistCount(0));

      const handleWishlistChange = (event) =>
        typeof event.detail?.count === "number" ? setWishlistCount(event.detail.count) : loadWishlistCount();

      loadWishlistCount();
      window.addEventListener("wishlist-updated", handleWishlistChange);
      return () => window.removeEventListener("wishlist-updated", handleWishlistChange);
    } else {
      const loadGuestWishlist = () => {
        try {
          const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
          setWishlistCount(list.length);
        } catch {
          setWishlistCount(0);
        }
      };
      loadGuestWishlist();
      const handleWishlistChange = (event) =>
        typeof event.detail?.count === "number" ? setWishlistCount(event.detail.count) : loadGuestWishlist();
      window.addEventListener("wishlist-updated", handleWishlistChange);
      return () => window.removeEventListener("wishlist-updated", handleWishlistChange);
    }
  }, [user?.role]);

  // Handle Search Submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    if (searchQuery.trim()) {
      navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/products");
    }
  };

  const handleWishlistClick = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    if (!user) {
      setSignInError("");
      setShowSignInModal("wishlist");
    } else {
      navigate("/wishlist");
    }
  };

  const handleCartClick = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    if (!user) {
      setSignInError("");
      setShowSignInModal("cart");
    } else {
      navigate("/cart");
    }
  };

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    setSignInLoading(true);
    setSignInError("");
    try {
      const r = await api.post("/auth/login", signInForm);
      login(r.data.data);
      const dest = showSignInModal === "wishlist" ? "/wishlist" : "/cart";
      setShowSignInModal(null);
      setSignInForm({ email: "", password: "" });
      navigate(dest);
    } catch (err) {
      setSignInError(
        err.response?.data?.message || "Invalid email or password. Please verify your credentials."
      );
    } finally {
      setSignInLoading(false);
    }
  };

  // Hide public header in dashboard paths
  if (
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/vendor") ||
    location.pathname.startsWith("/dashboard")
  ) {
    return null;
  }

  return (
    <header className="im-header">
      <div className="bg-north-ink border-b border-slate-800/60 text-slate-400 text-xs py-1.5 px-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live B2B Exchange
            </span>
            <span className="hidden md:inline text-slate-600">|</span>
            <span className="hidden md:inline text-slate-400">ISO 9001:2015 Verified Machinery & Equipment</span>
            <span className="hidden lg:inline text-slate-600">|</span>
            <span className="hidden lg:inline text-slate-400">Direct OEM Pricing & Real-Time Telemetry</span>
          </div>
          <div className="im-utility flex items-center gap-4 text-[11px] font-medium">
            <Link className="hidden md:flex" to="/about">About</Link>
            <Link className="hidden md:flex" to="/contact">Contact</Link>
            <Link className="hidden md:flex lg:hidden" to="/products">Catalog</Link>
            <Link to="/price-finder" title="Price Benchmarking" className="hover:text-amber-400 text-slate-300 transition-colors flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3 text-amber-400" />
              Price Finder
            </Link>
            <span className="text-slate-700">|</span>
            <a href="tel:+918005550199" className="hover:text-white text-slate-400 transition-colors hidden sm:flex items-center gap-1">
              <PhoneCall className="w-3 h-3 text-north-orange-deep" />
              Procurement Hotline
            </a>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav aria-label="Marketplace" className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          <Link className="im-home-link" to="/" aria-label="Industry Mandi home"><Logo dark/></Link>
          {/* Search Bar - Desktop & Tablet */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl items-center relative group"
          >
            <div className="relative w-full flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none group-focus-within:text-north-orange-deep transition-colors" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search catalog" placeholder="Search 12,000+ machines, CNCs, pumps, generators, OEMs..."
                className="w-full h-10 pl-10 pr-24 bg-north-charcoal-2 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-north-orange-deep focus:ring-2 focus:ring-north-orange-deep/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-16 p-1 text-slate-400 hover:text-white transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="absolute right-2 flex items-center gap-1">
                <kbd
                  onClick={() => searchInputRef.current?.focus()}
                  className="hidden lg:inline-flex items-center text-[10px] text-slate-400 bg-slate-800/90 border border-slate-700 rounded px-1.5 py-0.5 font-mono cursor-pointer hover:text-white"
                  title="Press Ctrl+K or Cmd+K to search"
                >
                  ⌘K
                </kbd>
                <button
                  type="submit"
                  className="h-7 px-2.5 rounded-lg bg-north-orange-deep text-white text-xs font-medium hover:bg-north-charcoal transition-colors shadow-xs"
                >
                  Search
                </button>
              </div>
            </div>
          </form>

          {/* Action Links & Utility Icons */}
          <div className="im-actions flex items-center gap-1 sm:gap-2">
            {/* Explore Catalog Link */}
            <Link
              to="/products"
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors text-decoration-none"
            >
              <Compass className="w-4 h-4 text-sky-400" />
              <span>Catalog</span>
            </Link>

            {/* Compare Drawer Quick Trigger */}
            <Link
              to="/compare"
              className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors"
              title="Compare Specifications"
              aria-label={`Compare Specifications (${compareCount} items)`}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {compareCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-sky-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-north-charcoal animate-scale-in">
                  {compareCount}
                </span>
              )}
            </Link>

            {/* Wishlist Button */}
            {(!user || user?.role === "buyer") && (
              <button
                type="button"
                onClick={handleWishlistClick}
                className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors"
                title="Wishlist"
                aria-label={`Wishlist (${wishlistCount} saved)`}
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-north-charcoal animate-scale-in">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </button>
            )}

            {/* Cart Button */}
            {(!user || user?.role === "buyer") && (
              <button
                type="button"
                onClick={handleCartClick}
                className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors"
                title="Procurement Cart"
                aria-label={`Procurement Cart (${cartCount} items)`}
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-north-orange-deep text-white text-[11px] font-bold flex items-center justify-center border-2 border-north-charcoal animate-scale-in">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </button>
            )}

            {/* User Account / Auth Actions */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2 ml-2 pl-2 border-l border-slate-700/80">
                <Link
                  to={dash}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors text-decoration-none"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-amber-400" />
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 rounded-lg transition-colors"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 ml-2 pl-2 border-l border-slate-700/80">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors text-decoration-none flex items-center gap-1"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-400" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-semibold shadow-xs hover:shadow-md transition-all text-decoration-none flex items-center gap-1"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(open => !open)}
              className="md:hidden p-2 text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-6 h-6 text-north-orange-deep" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar - Visible on Small Screens */}
        <div className="md:hidden mt-3">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search machinery, equipment, OEMs" placeholder="Search equipment..."
              className="w-full h-10 pl-10 pr-20 bg-north-charcoal-2 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-north-orange-deep"
            />
            <button
              type="submit"
              className="absolute right-1.5 h-7 px-3 rounded-lg bg-north-orange-deep text-white text-xs font-medium"
            >
              Search
            </button>
          </form>
        </div>

        {/* Mobile Drawer Navigation Menu */}
        {menuOpen && (
          <div data-lenis-prevent className="im-menu md:hidden mt-3 pt-3 border-t border-slate-800/80 animate-slide-up flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2 pb-2">
              <Link
                to="/products"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-medium text-decoration-none"
              >
                <Compass className="w-4 h-4 text-sky-400" />
                <span>All Machinery</span>
              </Link>
              <Link
                to="/price-finder"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-medium text-decoration-none"
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                <span>Price Finder</span>
              </Link>
              <Link
                to="/compare"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-medium text-decoration-none"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Compare ({compareCount})</span>
              </Link>
              <Link to="/contact" className="flex items-center gap-2 p-2.5 bg-slate-900 text-slate-200 text-xs font-medium">
                <PhoneCall size={16}/> Contact
              </Link>
              <Link
                to="/about"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-medium text-decoration-none"
              >
                <Building2 className="w-4 h-4 text-slate-400" />
                <span>About Us</span>
              </Link>
            </div>

            {!user && (
              <div className="p-3 bg-gradient-to-r from-slate-900 to-slate-850 rounded-xl border border-slate-800 flex items-center justify-between mb-2">
                <div>
                  <div className="text-xs font-semibold text-white">Sell on Industry Mandi</div>
                  <div className="text-[11px] text-slate-400">Reach 50,000+ verified enterprise buyers</div>
                </div>
                <Link
                  to="/register?role=vendor"
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs rounded-lg text-decoration-none"
                >
                  Join as Vendor
                </Link>
              </div>
            )}

            <div className="flex flex-col gap-1.5 pt-1">
              {user ? (
                <>
                  <Link
                    to={dash}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/80 text-white text-xs font-medium text-decoration-none"
                  >
                    <span className="flex items-center gap-2">
                      <LayoutDashboard className="w-4 h-4 text-amber-400" />
                      Go to Dashboard ({user.role?.toUpperCase()})
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmLogout(true);
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold text-decoration-none border border-slate-700"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-north-orange-deep text-white text-xs font-semibold text-decoration-none shadow-xs"
                  >
                    <span>Register</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Confirmation Modal for Logout */}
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

      {/* Quick Sign-In Modal */}
      {showSignInModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
          onClick={() => {
            setShowSignInModal(null);
            setSignInError("");
          }}
        >
          <div
            role="dialog" aria-modal="true" aria-label="Sign in" className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    showSignInModal === "wishlist"
                      ? "bg-rose-50 text-rose-600 border border-rose-200"
                      : "bg-sky-50 text-sky-600 border border-sky-200"
                  }`}
                >
                  {showSignInModal === "wishlist" ? (
                    <Heart className="w-4.5 h-4.5" />
                  ) : (
                    <ShoppingCart className="w-4.5 h-4.5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    {showSignInModal === "wishlist" ? "Sign In for Wishlist" : "Sign In to Access Cart"}
                  </h3>
                  <p className="text-[11px] text-slate-500">Industry Mandi Secure Access</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSignInModal(null);
                  setSignInError("");
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                {showSignInModal === "wishlist"
                  ? "Sign in with your verified buyer account to sync shortlisted machinery, view custom volume quotes, and receive stock alerts."
                  : "Sign in to review items in your procurement cart, configure delivery parameters, and request verified OEM invoices."}
              </p>

              {signInError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <span className="font-bold">•</span>
                  <span>{signInError}</span>
                </div>
              )}

              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Email Address
                  </label>
                  <input
                    type="email"
                    required
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep"
                    placeholder="buyer@enterprise.com"
                    value={signInForm.email}
                    onChange={(e) => setSignInForm({ ...signInForm, email: e.target.value })}
                    autoFocus
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700">Password</label>
                    <button
                      type="button"
                      className="text-xs text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Show
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep"
                    placeholder="••••••••"
                    value={signInForm.password}
                    onChange={(e) => setSignInForm({ ...signInForm, password: e.target.value })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={signInLoading}
                  className="w-full h-10 rounded-lg bg-north-orange-deep hover:bg-north-charcoal text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {signInLoading ? (
                    <>
                      <span className="w-4 h-4 im-spinner animate-spin" />
                      <span>Authenticating…</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Sign In & Continue</span>
                    </>
                  )}
                </button>

                <div className="pt-2 text-center text-xs text-slate-500">
                  New to Industry Mandi?{" "}
                  <Link
                    to={`/register?role=buyer&redirect=${encodeURIComponent(
                      showSignInModal === "wishlist" ? "/wishlist" : "/cart"
                    )}`}
                    className="font-semibold text-north-orange-deep hover:underline"
                    onClick={() => {
                      setShowSignInModal(null);
                      setMenuOpen(false);
                    }}
                  >
                    Register as Buyer
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default Header;
