import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { fmt, getDisplayPrice } from "../utils/helpers";
import { notifyCartChanged } from "../utils/events";
import EmptyState from "../components/ui/EmptyState";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Truck,
  ArrowRight,
  LogIn,
  Eye,
  EyeOff,
  Building2,
  AlertCircle,
  X
} from "lucide-react";

function CartPage() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem("cart") || "[]"));
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: "Factory Dock",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");
  const [message, setMessage] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user?.role !== "buyer") {
      setAddresses([]);
      setSelectedAddressId("");
      return;
    }
    let active = true;
    setAddressLoading(true);
    setAddressError("");
    api
      .get("/buyer/addresses")
      .then((response) => {
        if (!active) return;
        const saved = response.data.data || [];
        setAddresses(saved);
        setSelectedAddressId((current) =>
          current && saved.some((address) => String(address._id) === current)
            ? current
            : String(saved.find((address) => address.isDefault)?._id || saved[0]?._id || "")
        );
        setShowAddressForm(saved.length === 0);
      })
      .catch((error) => {
        if (active)
          setAddressError(
            error.response?.data?.message || error.message || "Unable to load saved delivery addresses."
          );
      })
      .finally(() => {
        if (active) setAddressLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.role]);

  const saveAddress = async (event) => {
    event.preventDefault();
    setAddressSaving(true);
    setAddressError("");
    try {
      const response = await api.post("/buyer/addresses", {
        ...addressForm,
        isDefault: addresses.length === 0,
      });
      const saved = response.data.data || [];
      setAddresses(saved);
      setSelectedAddressId(String(saved[saved.length - 1]?._id || ""));
      setAddressForm({
        label: "Plant / Warehouse",
        line1: "",
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        country: "India",
      });
      setShowAddressForm(false);
    } catch (error) {
      setAddressError(
        error.response?.data?.message || error.message || "Unable to save this delivery address."
      );
    } finally {
      setAddressSaving(false);
    }
  };

  const updateQuantity = (id, quantity) => {
    const next = items.map((item) =>
      item._id === id ? { ...item, quantity: Math.max(1, quantity) } : item
    );
    setItems(next);
    localStorage.setItem("cart", JSON.stringify(next));
    notifyCartChanged();
  };

  const remove = (id) => {
    const next = items.filter((item) => item._id !== id);
    setItems(next);
    localStorage.setItem("cart", JSON.stringify(next));
    notifyCartChanged();
  };

  const total = items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);

  const placeOrder = async (targetUser) => {
    const buyer = targetUser || user;
    if (!buyer || buyer.role !== "buyer") {
      setShowAuthModal(true);
      return;
    }
    if (checkingOut || !items.length) return;
    setCheckingOut(true);
    setOrderPlaced(false);
    try {
      const payload = items.map((item) => ({
        product: item._id || item.product,
        slug: item.slug || item._id,
        sku: item.sku,
        expectedPrice: item.price,
        quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
      }));
      const response = await api.post("/orders", { items: payload, addressId: selectedAddressId });
      if (!response.data?.data?.orders?.length) throw new Error("Order confirmation unavailable. Check your orders before retrying.");
      const numbers = (response.data?.data?.orders || []).map((order) => order.orderNumber).join(", ");
      localStorage.removeItem("cart");
      setItems([]);
      notifyCartChanged();
      setMessage(
        `Purchase order submitted successfully${
          numbers ? `: ${numbers}` : "! Direct OEM inventory allocation confirmed."
        }`
      );
      setOrderPlaced(true);
      setShowAuthModal(false);
    } catch (e) {
      setOrderPlaced(false);
      setMessage(e.response?.data?.message || e.message || "Unable to submit procurement order.");
    } finally {
      window.scrollTo({ top: 0, behavior: "instant" });
      setCheckingOut(false);
    }
  };

  const checkout = async () => {
    if (!user || user.role !== "buyer") {
      setShowAuthModal(true);
      return;
    }
    if (!selectedAddressId) {
      setAddressError("Please select or add a receiving plant/dock address before confirming your order.");
      return;
    }
    await placeOrder(user);
  };

  const handleModalLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const r = await api.post("/auth/login", authForm);
      const loggedInUser = r.data?.data?.user;
      if (loggedInUser?.role !== "buyer") {
        setAuthError(
          `This account is registered as '${loggedInUser?.role || "user"}'. Industrial procurement orders require a verified buyer account.`
        );
        setAuthLoading(false);
        return;
      }
      login(r.data.data);
      setShowAuthModal(false);
    } catch (err) {
      setAuthError(
        err.response?.data?.message || "Invalid credentials. Please verify your email and password."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="bg-north-bg min-h-screen text-slate-800 antialiased pb-24">
      {/* Page Header */}
      <div className="bg-north-charcoal text-white border-b border-slate-800 py-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Link to="/" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
              Home
            </Link>
            <span>/</span>
            <span className="text-amber-400 font-medium">Procurement Cart</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Enterprise Procurement Review
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl">
            Review equipment lines, dispatch schedules, and delivery specifications before submitting your official purchase order.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Order Status Message Banner */}
        {message && (
          <div
            className={`p-4 rounded-2xl mb-8 flex items-center justify-between gap-4 flex-wrap ${
              orderPlaced
                ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                : "bg-sky-50 border border-sky-200 text-sky-800"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold">{message}</span>
            </div>
            {orderPlaced && (
              <Link
                to="/buyer/account?section=orders"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 text-decoration-none"
              >
                <span>Track Purchase Orders</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}

        {/* Empty State */}
        {!items.length && !orderPlaced ? (
          <EmptyState
            icon={ShoppingCart}
            title="Your procurement cart is empty"
            description="Explore our verified industrial catalog to select heavy machinery, severe-duty motors, CNC tooling, and automation equipment."
            actionLabel="Explore Machinery Catalog"
            actionTo="/products"
          />
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Equipment Lines ({items.length})
                  </h2>
                  <span className="text-xs text-slate-500 font-medium">
                    All items direct OEM fulfilled
                  </span>
                </div>

                <div className="divide-y divide-slate-100 p-4 sm:p-6 space-y-4">
                  {items.map((item) => {
                    const imgUrl =
                      item.image ||
                      item.images?.[0]?.url ||
                      item.images?.[0] ||
                      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=300&q=80";

                    return (
                      <div
                        key={item._id}
                        className="pt-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        {/* Item Details */}
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <img
                            src={imgUrl}
                            alt={item.name}
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-bold text-north-orange-deep uppercase tracking-wider">
                              {item.brand || "Industrial OEM"}
                            </span>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-1">
                              {item.name}
                            </h3>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Unit Price: <span className="font-semibold text-slate-800">{fmt(item.price)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Quantity Stepper & Price Calculation */}
                        <div className="flex items-center justify-between sm:justify-end gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          {/* Stepper */}
                          <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-0.5 shadow-2xs">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item._id, (item.quantity || 1) - 1)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold text-slate-900 select-none">
                              {item.quantity || 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item._id, (item.quantity || 1) + 1)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
                              aria-label="Increase quantity"
                              disabled={checkingOut || (Number.isInteger(item.stock) && !item.hasVendorOffer && item.quantity >= item.stock)}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Line Total */}
                          <div className="text-right min-w-[90px]">
                            <div className="text-sm sm:text-base font-black text-slate-900">
                              {fmt((item.price || 0) * (item.quantity || 1))}
                            </div>
                            <span className="text-[10px] uppercase font-bold text-slate-400">
                              Excl. GST
                            </span>
                          </div>

                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() => remove(item._id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Remove item"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Address Section */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-north-orange-deep" />
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                      Delivery Plant / Receiving Dock
                    </h3>
                  </div>
                  {user?.role === "buyer" && !showAddressForm && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddressError("");
                        setShowAddressForm(true);
                      }}
                      className="text-xs font-bold text-north-orange-deep hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add New Address
                    </button>
                  )}
                </div>

                {user?.role !== "buyer" ? (
                  <p className="text-xs text-slate-500">
                    Sign in with your verified buyer credentials to specify your factory delivery address.
                  </p>
                ) : addressLoading ? (
                  <p className="text-xs text-slate-500">Loading verified dock addresses...</p>
                ) : (
                  <div className="space-y-3">
                    {addresses.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {addresses.map((address) => (
                          <label
                            key={address._id}
                            className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                              selectedAddressId === String(address._id)
                                ? "border-north-orange-deep bg-north-orange-deep/5 shadow-xs"
                                : "border-slate-200 hover:border-slate-300 bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="deliveryAddress"
                              value={address._id}
                              checked={selectedAddressId === String(address._id)}
                              onChange={() => {
                                setSelectedAddressId(String(address._id));
                                setAddressError("");
                              }}
                              className="mt-1 text-north-orange-deep focus:ring-north-orange-deep"
                            />
                            <div className="text-xs leading-relaxed">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{address.label || "Receiving Facility"}</span>
                                {address.isDefault && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-200 text-slate-700 font-semibold">
                                    Default
                                  </span>
                                )}
                              </div>
                              <div className="text-slate-600 mt-0.5">
                                {address.line1}
                                {address.line2 ? `, ${address.line2}` : ""}
                              </div>
                              <div className="text-slate-500">
                                {address.city}, {address.state} - {address.postalCode}
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}

                    {showAddressForm && (
                      <form
                        onSubmit={saveAddress}
                        className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                      >
                        <h4 className="text-xs font-bold text-slate-900 uppercase">
                          Add New Delivery Address
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Facility / Dock Label
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.label}
                              onChange={(e) =>
                                setAddressForm({ ...addressForm, label: e.target.value })
                              }
                              placeholder="e.g. Pune Plant Bay 4"
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Address Line 1
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.line1}
                              onChange={(e) =>
                                setAddressForm({ ...addressForm, line1: e.target.value })
                              }
                              placeholder="Plot No., Industrial Area, Road"
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              City
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.city}
                              onChange={(e) =>
                                setAddressForm({ ...addressForm, city: e.target.value })
                              }
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              State
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.state}
                              onChange={(e) =>
                                setAddressForm({ ...addressForm, state: e.target.value })
                              }
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Postal Code
                            </label>
                            <input
                              type="text"
                              required
                              value={addressForm.postalCode}
                              onChange={(e) =>
                                setAddressForm({ ...addressForm, postalCode: e.target.value })
                              }
                              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                          {addresses.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowAddressForm(false)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={addressSaving}
                            className="px-4 py-1.5 rounded-lg bg-north-orange-deep text-white text-xs font-bold shadow-2xs"
                          >
                            {addressSaving ? "Saving..." : "Save Delivery Address"}
                          </button>
                        </div>
                      </form>
                    )}

                    {addressError && (
                      <p className="text-xs text-red-600 font-semibold">{addressError}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Order Summary Card */}
            <aside className="lg:col-span-4 sticky top-24">
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100">
                  Procurement Summary
                </h3>

                <div className="space-y-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Subtotal (excl. taxes)</span>
                    <span className="font-bold text-slate-900">{fmt(total)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Pan-India Heavy Logistics</span>
                    </span>
                    <span className="text-emerald-700 font-bold">Covered by OEM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                      <span>Escrow Milestone Protection</span>
                    </span>
                    <span className="text-sky-700 font-bold">Zero Fee</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-sm font-bold text-slate-900">Estimated Total</span>
                    <span className="text-2xl font-black text-slate-900 tracking-tight">
                      {fmt(total)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Standard 18% GST invoice generated upon PO allocation
                  </div>
                </div>

                <button
                  type="button"
                  id="submit-order"
                  onClick={checkout}
                  disabled={checkingOut || addressLoading || (user?.role === "buyer" && !selectedAddressId)}
                  className="w-full h-12 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                >
                  {checkingOut ? (
                    <>
                      <span className="w-4 h-4 im-spinner animate-spin" />
                      <span>Submitting Purchase Order...</span>
                    </>
                  ) : (
                    <>
                      <span>Place order</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="pt-2 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Escrow secured · ISO 9001:2015 Tier-1 verification</span>
                </div>
              </div>
            </aside>
          </div>
        ) : null}
      </div>

      {/* Buyer Quick Auth Modal */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <LogIn className="w-5 h-5 text-north-orange-deep" />
                <h3 className="text-base font-bold text-slate-900">Sign in to Submit PO</h3>
              </div>
              <button
                aria-label="Close dialog" type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Submitting enterprise procurement orders requires an authorized buyer profile with GSTIN and shipping credentials.
            </p>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs mb-4">
                {authError}
              </div>
            )}

            <form onSubmit={handleModalLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Email Address
                </label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  placeholder="procurement@enterprise.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                  autoFocus
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold transition-all shadow-xs"
              >
                {authLoading ? "Authenticating..." : "Sign in to continue"}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                New buyer organization?{" "}
                <Link
                  to="/register?role=buyer"
                  onClick={() => setShowAuthModal(false)}
                  className="font-semibold text-north-orange-deep hover:underline"
                >
                  Register Buyer Account
                </Link>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CartPage;
