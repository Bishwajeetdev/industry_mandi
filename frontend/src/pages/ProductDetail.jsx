import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { fmt, getDisplayPrice } from "../utils/helpers";
import { notifyCartChanged, notifyWishlistChanged } from "../utils/events";
import { addToCompareQueue, removeFromCompareQueue } from "../utils/compareStorage";
import { INDUSTRIAL_CATALOG } from "../utils/catalogData";
import RecommendationCard from "../components/cards/RecommendationCard";
import Loading from "../components/common/Loading";
import ErrorState from "../components/common/ErrorState";
import {
  ShieldCheck,
  Truck,
  FileCheck,
  SlidersHorizontal,
  ShoppingCart,
  Heart,
  Star,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  Download,
  Store,
  ArrowRight,
  GitFork,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Zap,
  Info
} from "lucide-react";

function Product() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [recommendations, setRecommendations] = useState({ loading: true, data: null });
  const [wishMessage, setWishMessage] = useState("");
  const [cartAdded, setCartAdded] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 420);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const product = state.data?.product;
  const productId = product?._id;

  const load = () => {
    setState({ loading: true, data: null, error: "" });
    api
      .get(`/products/${slug}`)
      .then((r) => setState({ loading: false, data: r.data.data, error: "" }))
      .catch((e) => {
        const saved = localStorage.getItem(`catalogProduct:${slug}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            setState({
              loading: false,
              data: { product: parsed, offers: [], bestOffer: null, reviews: [] },
              error: "",
            });
            return;
          } catch {}
        }
        const fallback = INDUSTRIAL_CATALOG.find((p) => p.slug === slug || p._id === slug);
        if (fallback) {
          setState({
            loading: false,
            data: { product: fallback, offers: [], bestOffer: null, reviews: [] },
            error: "",
          });
          return;
        }
        setState({ loading: false, data: null, error: e.response?.data?.message || e.message });
      });
  };

  useEffect(() => {
    load();
  }, [slug]);

  useEffect(() => {
    let active = true;
    setRecommendations({ loading: true, data: null });

    const applyFallback = () => {
      if (!active) return;
      const currentProd =
        product || INDUSTRIAL_CATALOG.find((p) => p.slug === slug || p._id === slug);
      const currentCat = currentProd?.category;
      const others = INDUSTRIAL_CATALOG.filter((p) => p.slug !== slug && p._id !== slug);
      const catMatches = others.filter((p) => !currentCat || p.category === currentCat);
      const similarPool = catMatches.length >= 2 ? catMatches : others;
      const similar = similarPool.slice(0, 4).map((p) => ({
        product: p,
        reason: `Matched by category (${p.category}) & technical tier`,
      }));
      const diffCatMatches = others.filter((p) => p.category !== currentCat);
      const boughtTogether = (diffCatMatches.length ? diffCatMatches : others).slice(0, 3).map((p) => ({
        product: p,
        reason: "Suggested companion machinery for plant setup",
        fallback: true,
      }));
      setRecommendations({
        loading: false,
        data: {
          similar,
          boughtTogether,
          boughtTogetherBasedOnOrders: false,
        },
      });
    };

    api
      .get(`/products/${slug}/recommendations`)
      .then((response) => {
        if (!active) return;
        const resData = response.data?.data;
        if (resData && (resData.similar?.length || resData.boughtTogether?.length)) {
          setRecommendations({ loading: false, data: resData });
        } else {
          applyFallback();
        }
      })
      .catch(() => {
        applyFallback();
      });

    return () => {
      active = false;
    };
  }, [slug, product]);

  const getStoredCompareIds = () => {
    try {
      const list = JSON.parse(localStorage.getItem("compareProducts") || "[]");
      return list.map((item) => String(item._id));
    } catch {
      return [];
    }
  };
  const [compareIds, setCompareIds] = useState(getStoredCompareIds);

  useEffect(() => {
    const onCompare = () => setCompareIds(getStoredCompareIds());
    window.addEventListener("compare-updated", onCompare);
    return () => window.removeEventListener("compare-updated", onCompare);
  }, []);

  const isCompared = compareIds.includes(String(productId));

  const handleCompareToggle = () => {
    if (!product) return;
    if (isCompared) {
      removeFromCompareQueue(product._id);
      setWishMessage("Removed from SpecMatrix comparison queue.");
      setTimeout(() => setWishMessage(""), 2500);
    } else {
      const next = addToCompareQueue(product);
      if (next && next.some((p) => String(p._id) === String(product._id))) {
        setWishMessage("Added to SpecMatrix comparison queue.");
        setTimeout(() => setWishMessage(""), 2500);
      }
    }
  };

  useEffect(() => {
    if (!productId) {
      setIsWishlisted(false);
      return;
    }
    const checkWish = () => {
      try {
        const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
        setIsWishlisted(list.some((item) => String(item._id) === String(productId)));
      } catch {
        setIsWishlisted(false);
      }
    };
    checkWish();
    window.addEventListener("wishlist-updated", checkWish);
    return () => window.removeEventListener("wishlist-updated", checkWish);
  }, [productId]);

  if (state.loading) return <Loading label="Loading machinery intelligence…" />;
  if (state.error || !state.data?.product)
    return <ErrorState message={state.error || "Product not found"} onRetry={load} />;

  const { offers = [], bestOffer = null, reviews = [] } = state.data;

  const handleWishlistToggle = async () => {
    if (!product) return;
    const currentWishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
    const isAlready = currentWishlist.some((item) => String(item._id) === String(product._id));

    if (user?.role === "buyer" && product._id && product._id.length === 24) {
      try {
        const response = await api.post(`/buyer/wishlist/${product._id}`);
        const updatedList = Array.isArray(response.data?.data) ? response.data.data : [];
        localStorage.setItem("wishlist", JSON.stringify(updatedList));
        notifyWishlistChanged(updatedList);
        setIsWishlisted(updatedList.some((item) => String(item._id) === String(product._id)));
        setWishMessage(isAlready ? "Removed from wishlist." : "Saved to wishlist.");
        setTimeout(() => setWishMessage(""), 2500);
        return;
      } catch (e) {
        setWishMessage(e.response?.data?.message || e.message);
        return;
      }
    }

    const next = isAlready
      ? currentWishlist.filter((item) => String(item._id) !== String(product._id))
      : [...currentWishlist, product];
    localStorage.setItem("wishlist", JSON.stringify(next));
    notifyWishlistChanged(next);
    setIsWishlisted(!isAlready);
    setWishMessage(isAlready ? "Removed from wishlist." : "Saved to wishlist.");
    setTimeout(() => setWishMessage(""), 2500);
  };

  const addToCart = () => {
    if (!product) return;
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existing = cart.find((item) => String(item._id) === String(product._id));
    localStorage.setItem(
      "cart",
      JSON.stringify(
        existing
          ? cart.map((item) =>
              String(item._id) === String(product._id)
                ? { ...item, quantity: (item.quantity || 1) + 1 }
                : item
            )
          : [...cart, { ...product, price: getDisplayPrice(product), quantity: 1 }]
      )
    );
    notifyCartChanged();
    setCartAdded(true);
    setTimeout(() => setCartAdded(false), 2500);
  };

  // Image list handling
  const allImages =
    product.images && product.images.length
      ? product.images.map((img) => (typeof img === "string" ? img : img.url))
      : [product.image || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80"];

  const currentHeroImg = allImages[activeImageIndex] || allImages[0];
  const displayPrice = bestOffer?.price || product.price || getDisplayPrice(product) || 45000;
  const oldPrice = product.oldPrice || Math.round(displayPrice * 1.15);
  const discountPercent =
    oldPrice > displayPrice ? Math.round(((oldPrice - displayPrice) / oldPrice) * 100) : null;

  return (
    <div className="bg-north-bg text-slate-800 antialiased min-h-screen pb-24">
      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200/80 py-3.5">
        <div className="container mx-auto px-4 flex items-center gap-2 text-xs text-slate-500 overflow-x-auto">
          <Link to="/" className="text-slate-500 hover:text-slate-900 transition-colors text-decoration-none">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link to="/products" className="text-slate-500 hover:text-slate-900 transition-colors text-decoration-none">
            Machinery Catalog
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link
            to={`/products?category=${encodeURIComponent(product.category || "")}`}
            className="text-slate-500 hover:text-slate-900 transition-colors text-decoration-none whitespace-nowrap"
          >
            {product.category || "Industrial Equipment"}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-900 font-semibold truncate max-w-xs">{product.name}</span>
        </div>
      </div>

      {/* Main Product Showcase */}
      <main className="container mx-auto px-4 py-8 space-y-10">
        {/* Top Product Hero Block */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Multi-Image Gallery & Trust Assurance */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
              {/* Hero Image */}
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center">
                <img
                  src={currentHeroImg}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80";
                  }}
                />

                {/* OEM Verified Badge */}
                <div className="absolute top-3 left-3">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-500 text-slate-950 shadow-md">
                    <ShieldCheck className="w-4 h-4 text-slate-950" />
                    <span>OEM Verified Listing</span>
                  </span>
                </div>

                {/* Stock Pill */}
                <div className="absolute top-3 right-3">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-900 text-white">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>{product.badge || "IN STOCK"}</span>
                  </span>
                </div>
              </div>

              {/* Thumbnail Selector */}
              {allImages.length > 1 && (
                <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                        activeImageIndex === idx
                          ? "border-north-orange-deep ring-2 ring-north-orange-deep/20"
                          : "border-slate-200 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Industrial Trust Ribbon */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-slate-900">Escrow Security</div>
                  <div className="text-[11px] text-slate-500">Pay on dock clearance</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-sky-600 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-slate-900">Pan-India Freight</div>
                  <div className="text-[11px] text-slate-500">Real-time GPS tracking</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex items-center gap-2.5">
                <FileCheck className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-slate-900">OEM Test Cert</div>
                  <div className="text-[11px] text-slate-500">Full factory report</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Title, Commercial Terms, Action Matrix */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-xs flex flex-col">
            {/* Header Tags */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700 border border-slate-200">
                <Building2 className="w-3.5 h-3.5 text-north-orange-deep" />
                <span>{product.brand || "OEM Manufacturer"}</span>
              </span>
              <span className="font-mono text-slate-400 text-xs">
                SKU: {product.sku || (product._id ? `IM-${String(product._id).slice(-6).toUpperCase()}` : "IM-10492")}
              </span>
            </div>

            {/* Product Title */}
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-3">
              {product.name}
            </h1>

            {/* Ratings & Certifications */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-6">
              <div className="flex items-center gap-1 text-amber-500 font-bold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{product.rating || "4.8"}</span>
                <span className="text-slate-400 font-normal">
                  ({product.reviewCount || 24} verified buyer reviews)
                </span>
              </div>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ISO 9001:2015 Tier-1 Audited
              </span>
            </div>

            {/* Pricing Box */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 mb-6">
              <span className="text-[10px] font-bold uppercase tracking-wider text-north-orange-deep">
                DIRECT OEM PROCUREMENT PRICE
              </span>
              <div className="flex items-baseline gap-3 mt-1.5 mb-2 flex-wrap">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {fmt(displayPrice)}
                </div>
                {oldPrice && (
                  <div className="flex items-center gap-2">
                    <del className="text-sm sm:text-base text-slate-400 font-normal">
                      {fmt(oldPrice)}
                    </del>
                    {discountPercent && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Save {discountPercent}%
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-2 border-t border-slate-200/60">
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Excl. 18% GST (Tax Invoice Provided)
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-600" /> Dispatch within 24-48 business hours
                </span>
              </div>
            </div>

            {/* Primary Action Button Cluster */}
            <div className="space-y-3 mb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Procure / Add to Cart */}
                <button
                  type="button"
                  onClick={addToCart}
                  className={`h-12 px-6 rounded-xl font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 ${
                    cartAdded
                      ? "bg-emerald-600 text-white"
                      : "bg-north-orange-deep hover:bg-north-charcoal text-white hover:shadow-md"
                  }`}
                >
                  {cartAdded ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Added to Procurement Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add to Procurement Cart</span>
                    </>
                  )}
                </button>

                {/* Compare Product Button */}
                <button
                  type="button"
                  onClick={handleCompareToggle}
                  className={`h-12 px-6 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 border ${
                    isCompared
                      ? "bg-sky-50 text-sky-700 border-sky-300"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400"
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>{isCompared ? "In SpecMatrix Compare" : "Compare Specifications"}</span>
                </button>
              </div>

              {/* Wishlist Button & Quick Matrix Launch */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                    isWishlisted
                      ? "text-rose-600 bg-rose-50 border border-rose-200"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? "fill-rose-600" : ""}`} />
                  <span>{isWishlisted ? "Saved to Wishlist" : "Save to Shortlist"}</span>
                </button>

                <Link
                  to={`/compare?ids=${[product._id, ...compareIds.filter((id) => id !== String(product._id))]
                    .slice(0, 4)
                    .join(",")}`}
                  className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 text-decoration-none"
                >
                  <span>Launch Side-by-Side Matrix</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {wishMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{wishMessage}</span>
                </div>
              )}
            </div>

            {/* Vendor / Admin Quick Management Shortcuts */}
            {user?.role === "vendor" && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900">
                  Vendor Partner Option: Pair your stock offer to this SKU
                </span>
                <Link
                  to={`/vendor/pairing?product=${product._id}`}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold text-decoration-none"
                >
                  Pair Product
                </Link>
              </div>
            )}

            {user?.role === "admin" && (
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-purple-900">
                  Admin Action: Review vendor pairing queues
                </span>
                <Link
                  to="/admin/pairings?status=pending"
                  className="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold text-decoration-none"
                >
                  Review Pairings
                </Link>
              </div>
            )}

            {/* Description / Overview */}
            <div className="mt-auto pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Equipment Description
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {product.description ||
                  "Precision industrial machinery and tooling manufactured under strict ISO 9001 guidelines for continuous high-load operations."}
              </p>
            </div>
          </div>
        </div>

        {/* Technical Specification Matrix */}
        {(Object.keys(product.specifications || {}).length > 0 ||
          Object.keys(product.technicalSpecifications || {}).length > 0 ||
          product.oemManual?.url) && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
                  ENGINEERING METRICS
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Technical Specifications &amp; Standards
                </h2>
              </div>
              {product.oemManual?.url && (
                <a
                  href={product.oemManual.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs text-decoration-none"
                >
                  <Download className="w-4 h-4 text-north-orange-deep" />
                  <span>Download Factory Datasheet (PDF)</span>
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.keys(product.specifications || {}).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 font-bold text-xs uppercase tracking-wider text-slate-700">
                    Operating Parameters
                  </div>
                  <div className="divide-y divide-slate-100">
                    {Object.entries(product.specifications || {}).map(([key, val]) => (
                      <div key={key} className="px-5 py-3 flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">{key}</span>
                        <span className="font-mono font-bold text-slate-900">{String(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(product.technicalSpecifications || {}).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 font-bold text-xs uppercase tracking-wider text-slate-700">
                    OEM Standards &amp; Enclosure
                  </div>
                  <div className="divide-y divide-slate-100">
                    {Object.entries(product.technicalSpecifications || {}).map(([key, val]) => (
                      <div key={key} className="px-5 py-3 flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">{key}</span>
                        <span className="font-mono font-bold text-slate-900">{String(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Verified Vendor Offers Section */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Store className="w-5 h-5 text-north-orange-deep" />
            <h3 className="text-lg font-bold text-slate-900">Verified Vendor Offers &amp; Lead Times</h3>
          </div>

          {offers.length ? (
            <div className="space-y-3">
              {offers.map((offer) => (
                <div
                  key={offer._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {offer.vendor?.profile?.company || offer.vendor?.name}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                        {offer.stock?.replace("_", " ") || "In Stock"}
                      </span>
                      <span>Verified Tier-1 Supplier</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-base font-black text-slate-900">{fmt(offer.price)}</div>
                      <span className="text-[10px] text-slate-400">Excl. GST</span>
                    </div>

                    {offer.sellerUrl ? (
                      <a
                        href={offer.sellerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl bg-north-orange-deep text-white text-xs font-bold flex items-center gap-1 text-decoration-none shadow-xs"
                      >
                        <span>Buy from OEM</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={addToCart}
                        className="px-4 py-2 rounded-xl bg-north-orange-deep text-white text-xs font-bold shadow-xs"
                      >
                        Procure
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500 border border-dashed border-slate-200">
              No secondary vendor offers listed currently. This unit is fulfilled directly by the primary manufacturer.
            </div>
          )}
        </div>

        {/* AI Recommendations & Plant Companions */}
        {recommendations.data?.similar?.length > 0 && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
                AI SPEC MATCH
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Comparable Machinery in This Category
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendations.data.similar.map((rec, idx) => (
                <RecommendationCard
                  key={rec.product?._id || idx}
                  product={rec.product}
                  reason={rec.reason}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Sticky Bar on Scroll */}
      {showStickyBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-3 shadow-2xl animate-slide-up">
          <div className="container mx-auto px-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={currentHeroImg}
                alt={product.name}
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-slate-900 line-clamp-1 max-w-sm">
                  {product.name}
                </div>
                <div className="text-sm font-black text-slate-900">{fmt(displayPrice)}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCompareToggle}
                className={`h-10 px-3 sm:px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  isCompared
                    ? "bg-sky-50 text-sky-700 border-sky-300"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isCompared ? "Comparing" : "Compare"}</span>
              </button>

              <button
                type="button"
                onClick={addToCart}
                className="h-10 px-5 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{cartAdded ? "Added" : "Add to Cart"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Product;
