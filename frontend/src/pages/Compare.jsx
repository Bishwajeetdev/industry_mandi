import React, { useEffect, useRef, useState, useMemo } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { fmt, getDisplayPrice, haveSameProductCategory } from "../utils/helpers";
import { notifyCartChanged, notifyWishlistChanged } from "../utils/events";
import { clearCompareQueue, removeFromCompareQueue, addToCompareQueue } from "../utils/compareStorage";
import {
  BENCHMARK_PRESETS,
  TELEMETRY_METRICS,
  buildFallbackCompareData,
  INDUSTRIAL_CATALOG
} from "../utils/catalogData";
import Loading from "../components/common/Loading";
import ErrorState from "../components/common/ErrorState";
import {
  Trophy,
  CheckCircle2,
  X,
  ShieldCheck,
  Scale,
  Plus,
  Share2,
  Printer,
  Trash2,
  Filter,
  Sparkles,
  Cpu,
  ArrowRight,
  ShoppingCart,
  Check,
  Heart,
  Info,
  ExternalLink,
  Layers,
  Eye,
  TrendingUp,
  Zap,
  Highlighter,
  SlidersHorizontal,
  ChevronRight,
  Search,
  PackageCheck,
  Truck
} from "lucide-react";

function Compare() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const ids = params.get("ids") || "";
  const [state, setState] = useState({ loading: !!ids, data: null, error: "" });

  // Interactive controls
  const [highlightDiffs, setHighlightDiffs] = useState(false);
  const [diffsOnly, setDiffsOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerApiProducts, setPickerApiProducts] = useState([]);
  const [loadingPicker, setLoadingPicker] = useState(false);

  useEffect(() => {
    if (!showAddModal) return;
    setLoadingPicker(true);
    const cat = state.data?.results?.[0]?.product?.category;
    const p = { limit: 50 };
    if (cat) p.category = cat;
    api
      .get("/products", { params: p })
      .then((r) => {
        setPickerApiProducts(Array.isArray(r.data?.data?.items) ? r.data.data.items : []);
      })
      .catch(() => {
        setPickerApiProducts([]);
      })
      .finally(() => {
        setLoadingPicker(false);
      });
  }, [showAddModal, state.data]);

  const [copied, setCopied] = useState(false);
  const [cartAdded, setCartAdded] = useState({});
  const [savedWishlist, setSavedWishlist] = useState({});
  const [emptySearch, setEmptySearch] = useState("");
  const [emptySelected, setEmptySelected] = useState([]);

  // Live persistent cart tracking
  const [cartMap, setCartMap] = useState(() => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      const m = {};
      cart.forEach((c) => {
        if (c._id) m[c._id] = true;
        if (c.slug) m[c.slug] = true;
        if (c.name) m[c.name] = true;
      });
      return m;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const syncCart = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("cart") || "[]");
        const m = {};
        cart.forEach((c) => {
          if (c._id) m[c._id] = true;
          if (c.slug) m[c.slug] = true;
          if (c.name) m[c.name] = true;
        });
        setCartMap(m);
      } catch {}
    };
    window.addEventListener("cart-updated", syncCart);
    return () => window.removeEventListener("cart-updated", syncCart);
  }, []);

  const isProductInCart = (prod) => {
    if (!prod) return false;
    return !!(
      cartMap[prod._id] ||
      cartAdded[prod._id] ||
      (prod.slug && (cartMap[prod.slug] || cartAdded[prod.slug])) ||
      (prod.name && (cartMap[prod.name] || cartAdded[prod.name]))
    );
  };

  const load = () => {
    if (!ids) {
      setState({ loading: false, data: null, error: "" });
      return;
    }
    setState({ loading: true, data: null, error: "" });
    api
      .get("/products/compare", { params: { ids } })
      .then((r) => {
        const data = r.data.data;
        if (data?.results) {
          data.results.forEach((res) => {
            const raw = Number(res.price || res.product?.price || 0);
            res.price = raw > 0 ? raw : getDisplayPrice(res.product);
            if (!res.product.price || res.product.price <= 0) {
              res.product.price = res.price;
            }
            const match = INDUSTRIAL_CATALOG.find(
              (cat) => cat._id === res.product?._id || cat.slug === res.product?.slug
            );
            if (match) {
              res.product = {
                ...match,
                ...res.product,
                price: res.price,
                specifications: {
                  ...(match.specifications || {}),
                  ...(typeof res.product.specifications === "object" ? res.product.specifications : {})
                },
                technicalSpecifications: {
                  ...(match.technicalSpecifications || {}),
                  ...(typeof res.product.technicalSpecifications === "object"
                    ? res.product.technicalSpecifications
                    : {})
                }
              };
            }
          });
        }
        setState({ loading: false, data, error: "" });
      })
      .catch((err) => {
        if (err.response?.status === 422) {
          setState({
            loading: false,
            data: null,
            error: err.response?.data?.message || "Compare products from the same category only"
          });
          return;
        }
        const savedProducts = JSON.parse(localStorage.getItem("compareProducts") || "[]");
        const fallbackData = buildFallbackCompareData(ids, savedProducts);
        if (
          fallbackData?.results?.length > 1 &&
          !haveSameProductCategory(fallbackData.results.map((result) => result.product))
        ) {
          setState({
            loading: false,
            data: null,
            error: "Compare products from the same specified category only"
          });
          return;
        }
        setState({ loading: false, data: fallbackData, error: "" });
      });
  };

  useEffect(() => {
    load();
  }, [ids]);

  useEffect(() => {
    const handleLogout = () => {
      clearCompareQueue();
      setParams({});
      setState({ loading: false, data: null, error: "" });
      setEmptySelected([]);
    };
    window.addEventListener("account-logged-out", handleLogout);
    return () => window.removeEventListener("account-logged-out", handleLogout);
  }, [setParams]);

  useEffect(() => {
    try {
      const wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
      const map = {};
      wishlist.forEach((item) => {
        if (item?._id) map[item._id] = true;
      });
      setSavedWishlist(map);
    } catch {}
  }, [state.data]);

  const removeMachine = (productId) => {
    const idList = ids.split(",").filter(Boolean);
    const updated = idList.filter((id) => id !== productId);

    try {
      const saved = JSON.parse(localStorage.getItem("compareProducts") || "[]");
      const nextSaved = saved.filter((p) => p._id !== productId);
      localStorage.setItem("compareProducts", JSON.stringify(nextSaved));
      window.dispatchEvent(new CustomEvent("compare-updated", { detail: { products: nextSaved } }));
    } catch {}

    if (updated.length > 0) {
      setParams({ ids: updated.join(",") });
    } else {
      setParams({});
    }
  };

  const addMachine = (product) => {
    const idList = ids.split(",").filter(Boolean);
    if (idList.length >= 4) return;
    const comparedProducts = state.data?.results?.map((result) => result.product) || [];
    if (comparedProducts.length && !haveSameProductCategory([...comparedProducts, product])) {
      const currentCat = comparedProducts[0]?.category || "the selected product category";
      alert(
        `Cannot compare products from different categories. All compared products must belong to "${currentCat}".`
      );
      return;
    }
    if (!idList.includes(product._id)) {
      const nextIds = [...idList, product._id];
      setParams({ ids: nextIds.join(",") });

      try {
        const saved = JSON.parse(localStorage.getItem("compareProducts") || "[]");
        if (!saved.some((p) => p._id === product._id)) {
          const nextSaved = [...saved, product].slice(0, 4);
          localStorage.setItem("compareProducts", JSON.stringify(nextSaved));
          window.dispatchEvent(new CustomEvent("compare-updated", { detail: { products: nextSaved } }));
        }
      } catch {}
    }
    setShowAddModal(false);
  };

  const handleAddToCart = (product, price) => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      const pid = String(product?._id || product?.slug || product?.name);
      const existing = cart.find(
        (item) =>
          String(item._id) === pid ||
          (product.slug && item.slug === product.slug) ||
          (product.name && item.name === product.name)
      );
      const finalPrice = Number(price || product?.price || getDisplayPrice(product));
      const updatedCart = existing
        ? cart.map((item) =>
            String(item._id) === pid ||
            (product.slug && item.slug === product.slug) ||
            (product.name && item.name === product.name)
              ? { ...item, quantity: (item.quantity || 1) + 1 }
              : item
          )
        : [...cart, { ...product, _id: pid, price: finalPrice, quantity: 1 }];
      localStorage.setItem("cart", JSON.stringify(updatedCart));
      notifyCartChanged();
      setCartAdded((prev) => ({
        ...prev,
        [pid]: true,
        [product._id]: true,
        ...(product.slug ? { [product.slug]: true } : {}),
        ...(product.name ? { [product.name]: true } : {})
      }));
      setCartMap((prev) => ({
        ...prev,
        [pid]: true,
        [product._id]: true,
        ...(product.slug ? { [product.slug]: true } : {}),
        ...(product.name ? { [product.name]: true } : {})
      }));
    } catch (e) {
      console.error("Failed to add to cart", e);
    }
  };

  const handleSaveWishlist = (product) => {
    try {
      const wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
      const exists = wishlist.some((item) => item._id === product._id);
      let nextWishlist;
      if (exists) {
        nextWishlist = wishlist.filter((item) => item._id !== product._id);
        setSavedWishlist((prev) => ({ ...prev, [product._id]: false }));
      } else {
        nextWishlist = [...wishlist, product];
        setSavedWishlist((prev) => ({ ...prev, [product._id]: true }));
      }
      localStorage.setItem("wishlist", JSON.stringify(nextWishlist));
      notifyWishlistChanged(nextWishlist);
    } catch (e) {
      console.error("Failed to update wishlist", e);
    }
  };

  const handleCopyLink = () => {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2400);
        })
        .catch(() => {
          fallbackCopy(url);
        });
    } else {
      fallbackCopy(url);
    }
  };

  const fallbackCopy = (text) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleClearAll = () => {
    clearCompareQueue();
    setParams({});
  };

  const getProductSpec = (product, key) => {
    const specs =
      product.specifications instanceof Map
        ? Object.fromEntries(product.specifications)
        : typeof product.specifications === "object" && product.specifications !== null
        ? product.specifications
        : {};
    if (specs[key] !== undefined && specs[key] !== null) return String(specs[key]);

    const techSpecs =
      product.technicalSpecifications instanceof Map
        ? Object.fromEntries(product.technicalSpecifications)
        : typeof product.technicalSpecifications === "object" && product.technicalSpecifications !== null
        ? product.technicalSpecifications
        : {};
    if (techSpecs[key] !== undefined && techSpecs[key] !== null) return String(techSpecs[key]);

    return "—";
  };

  const dynamicSpecKeys = useMemo(() => {
    if (!state.data?.results) return [];
    const keys = new Set();
    state.data.results.forEach((r) => {
      const p = r.product;
      const specs =
        p.specifications instanceof Map
          ? Object.fromEntries(p.specifications)
          : typeof p.specifications === "object" && p.specifications !== null
          ? p.specifications
          : {};
      Object.keys(specs).forEach((k) => {
        if (!["Price", "Brand", "Category", "Warranty", "Pan-India Freight"].includes(k)) {
          keys.add(k);
        }
      });
      const techSpecs =
        p.technicalSpecifications instanceof Map
          ? Object.fromEntries(p.technicalSpecifications)
          : typeof p.technicalSpecifications === "object" && p.technicalSpecifications !== null
          ? p.technicalSpecifications
          : {};
      Object.keys(techSpecs).forEach((k) => keys.add(k));
    });
    return Array.from(keys);
  }, [state.data]);

  const checkIsDifferent = (values) => {
    if (values.length <= 1) return false;
    const first = String(values[0] || "").trim().toLowerCase();
    return values.some((v) => String(v || "").trim().toLowerCase() !== first);
  };

  const availablePickerProducts = useMemo(() => {
    const currentIds = ids.split(",").filter(Boolean);
    const cat = state.data?.results?.[0]?.product?.category;
    const combined = [...pickerApiProducts];
    if (typeof INDUSTRIAL_CATALOG !== "undefined" && Array.isArray(INDUSTRIAL_CATALOG)) {
      INDUSTRIAL_CATALOG.forEach((item) => {
        if (!combined.some((p) => String(p._id) === String(item._id) || p.name === item.name)) {
          if (!cat || (item.category && item.category.trim().toLowerCase() === cat.trim().toLowerCase())) {
            combined.push(item);
          }
        }
      });
    }
    return combined.filter((p) => {
      if (currentIds.includes(String(p._id))) return false;
      if (cat && p.category && p.category.trim().toLowerCase() !== cat.trim().toLowerCase()) return false;
      if (!pickerSearch.trim()) return true;
      const term = pickerSearch.toLowerCase();
      return (
        (p.name && p.name.toLowerCase().includes(term)) ||
        (p.brand && p.brand.toLowerCase().includes(term)) ||
        (p.category && p.category.toLowerCase().includes(term)) ||
        (p.model && p.model.toLowerCase().includes(term))
      );
    });
  }, [ids, pickerSearch, pickerApiProducts, state.data]);

  const emptyCatalogItems = useMemo(() => {
    if (!emptySearch.trim()) return INDUSTRIAL_CATALOG;
    const term = emptySearch.toLowerCase();
    return INDUSTRIAL_CATALOG.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.brand.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term)
    );
  }, [emptySearch]);

  const toggleEmptySelection = (productId) => {
    setEmptySelected((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 4) return prev;
      if (prev.length > 0) {
        const firstItem = INDUSTRIAL_CATALOG.find((p) => String(p._id) === String(prev[0]));
        const currentItem = INDUSTRIAL_CATALOG.find((p) => String(p._id) === String(productId));
        if (!haveSameProductCategory([firstItem, currentItem])) {
          alert(
            `Cannot compare products from different or unspecified categories. First selected category is "${
              firstItem?.category || "unspecified"
            }".`
          );
          return prev;
        }
      }
      return [...prev, productId];
    });
  };

  const launchEmptySelection = () => {
    if (emptySelected.length >= 2) {
      setParams({ ids: emptySelected.join(",") });
    }
  };

  // -------------------------------------------------------------
  // EMPTY STATE: When no products are in the comparison URL
  // -------------------------------------------------------------
  if (!ids) {
    return (
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6" aria-label="breadcrumb">
          <Link to="/" className="text-slate-500 hover:text-slate-900 transition-colors">
            Marketplace
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800">SpecMatrix™ Telemetry Engine</span>
        </nav>

        {/* Hero Section */}
        <section className="bg-gradient-to-br from-north-charcoal via-north-charcoal-2 to-north-charcoal text-white rounded-3xl p-8 sm:p-12 mb-8 border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-north-orange-deep/10 text-north-orange-deep border border-north-orange-deep/30 mb-4">
              <span className="w-2 h-2 rounded-full bg-north-orange-deep animate-pulse" />
              <span>PRECISION SPECMATRIX™ EVALUATION ENGINE</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white mb-4">
              Machinery Telemetry &amp; Multi-Vendor Validation
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
              Compare industrial machines side-by-side. Calculate multi-factor engineering telemetry, benchmark efficiency classes, and inspect direct OEM commercial terms.
            </p>
          </div>
        </section>

        {/* Benchmark Presets */}
        <section className="mb-12">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
              PRE-CONFIGURED BENCHMARKS
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              Popular Machinery Comparisons
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              One-click access to curated engineering evaluations in heavy industry categories.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BENCHMARK_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-north-orange-deep flex items-center justify-center font-bold text-sm mb-3">
                    <Scale className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">{preset.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">{preset.desc}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">
                    {preset.ids.length} Machines
                  </span>
                  <Link
                    to={`/compare?ids=${preset.ids.join(",")}`}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors text-decoration-none shadow-xs"
                  >
                    <span>Launch Matrix</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Machinery Selector on Empty Page */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
                CATALOG SELECTOR
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                Build Custom Machinery Comparison
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Select 2 to 4 equipment units from the catalog to launch deep technical evaluation.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-north-orange-deep focus:ring-2 focus:ring-north-orange-deep/20 transition-all"
                placeholder="Search motors, CNC, pumps, VFDs..."
                value={emptySearch}
                onChange={(e) => setEmptySearch(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {emptyCatalogItems.map((prod) => {
              const isSelected = emptySelected.includes(prod._id);
              return (
                <div
                  key={prod._id}
                  className={`rounded-2xl border p-4 transition-all flex flex-col justify-between ${
                    isSelected
                      ? "border-north-orange-deep bg-orange-50/20 ring-2 ring-north-orange-deep/20"
                      : "border-slate-200/90 bg-white hover:border-slate-300 shadow-2xs"
                  }`}
                >
                  <div>
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-50 p-2 mb-3 relative flex items-center justify-center">
                      <img
                        src={prod.image}
                        alt={prod.name}
                        loading="lazy"
                        className="w-full h-full object-contain"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/90 text-white backdrop-blur-xs">
                        {prod.brand}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      {prod.category}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 mb-2">
                      {prod.name}
                    </h4>
                    <p className="text-sm font-black text-slate-900 mb-3">
                      {fmt(getDisplayPrice(prod))}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? "bg-north-orange-deep text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                    }`}
                    onClick={() => toggleEmptySelection(prod._id)}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Selected ({emptySelected.indexOf(prod._id) + 1}/4)</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Compare</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {emptySelected.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4">
              <div>
                <span className="text-sm font-bold block">
                  {emptySelected.length} machine{emptySelected.length === 1 ? "" : "s"} chosen
                </span>
                <span className="text-[11px] text-slate-400">
                  {emptySelected.length < 2 ? "Select at least 1 more" : "Ready to evaluate"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  onClick={() => setEmptySelected([])}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="px-5 py-2 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  disabled={emptySelected.length < 2}
                  onClick={launchEmptySelection}
                >
                  <span>Launch SpecMatrix</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    );
  }

  // -------------------------------------------------------------
  // LOADING / ERROR STATES
  // -------------------------------------------------------------
  if (state.loading) return <Loading label="Calculating verified SpecMatrix telemetry…" />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;
  if (!state.data?.results?.length) {
    return (
      <main className="container mx-auto px-4 py-16 text-center max-w-xl">
        <Scale className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h2 className="text-2xl font-black text-slate-900 mb-2">No products found for comparison</h2>
        <p className="text-xs sm:text-sm text-slate-500 mb-6">
          The requested equipment IDs could not be resolved in the catalog.
        </p>
        <Link
          to="/compare"
          className="px-5 py-2.5 rounded-xl bg-north-orange-deep text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"
        >
          <span>Reset SpecMatrix</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </main>
    );
  }

  const { results, summary } = state.data;
  const bestProduct = results[0];

  return (
    <main className="container mx-auto px-4 py-6 max-w-6xl pb-36">
      {/* Toast Notification */}
      {copied && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Comparison link copied to clipboard!</span>
        </div>
      )}

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 mb-4" aria-label="breadcrumb">
        <Link to="/" className="text-slate-500 hover:text-slate-900 transition-colors">
          Marketplace
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to="/products" className="text-slate-500 hover:text-slate-900 transition-colors">
          Industrial Catalog
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">SpecMatrix™ Telemetry</span>
      </nav>

      {/* Header & Interactive Action Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 text-slate-200 border border-slate-800 shadow-2xs mb-2">
            <span className="w-2 h-2 rounded-full bg-north-orange-deep animate-pulse" />
            <span className="text-north-orange-deep font-bold">PRECISION SPECMATRIX™</span>
            <span className="text-slate-400 font-medium">ENGINE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Machinery Telemetry &amp; Multi-Vendor Validation
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Side-by-side engineering evaluation, verified OEM telemetry tolerances, and direct commercial terms.
          </p>
        </div>

        {/* Modern Pill Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              highlightDiffs
                ? "bg-amber-500 text-white border-amber-600 shadow-xs ring-2 ring-amber-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
            onClick={() => setHighlightDiffs((v) => !v)}
            title="Highlight specifications that differ across models"
          >
            <Highlighter className="w-3.5 h-3.5 text-amber-500" />
            <span>Highlight Differences</span>
          </button>
          <button
            type="button"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              diffsOnly
                ? "bg-north-slate-600 text-white border-sky-600 shadow-xs ring-2 ring-sky-300"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
            onClick={() => setDiffsOnly((v) => !v)}
            title="Filter to only show rows with differing specs"
          >
            <Filter className="w-3.5 h-3.5 text-sky-600" />
            <span>Differences Only</span>
          </button>
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            onClick={handleCopyLink}
            title="Share comparison matrix"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Share</span>
          </button>
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            onClick={handlePrint}
            title="Print or export spec sheet"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print Sheet</span>
          </button>
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            onClick={handleClearAll}
            title="Clear comparison"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Modern Executive Telemetry Summary Banner (Explicit contrast protection) */}
      <div
        className="rounded-2xl p-5 sm:p-6 mb-6 shadow-md border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden"
        style={{
          background: "var(--charcoal)",
          color: "#ffffff"
        }}
      >
        <div className="flex items-start gap-4">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-inner"
            style={{
              background: "rgba(255, 77, 38, 0.12)",
              border: "1px solid rgba(255, 77, 38, 0.3)",
              color: "#ff4d26"
            }}
          >
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <strong className="text-sm sm:text-base font-bold text-white tracking-wide">
                OEM Telemetry Intelligence Verdict
              </strong>
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono"
                style={{
                  background: "rgba(2, 132, 199, 0.2)",
                  color: "#38bdf8",
                  border: "1px solid rgba(2, 132, 199, 0.4)"
                }}
              >
                VERIFIED ALGORITHM
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl font-normal">{summary}</p>
          </div>
        </div>

        {bestProduct && (
          <div
            className="p-3.5 bg-north-charcoal-2 rounded-xl shrink-0 self-stretch md:self-auto min-w-[200px]"
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "none"
            }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
              TOP BENCHMARK
            </span>
            <strong className="text-sm font-bold text-white truncate block">
              {bestProduct.product.name}
            </strong>
            <span
              className="text-xs font-mono font-bold mt-1 inline-block px-2 py-0.5 rounded"
              style={{
                background: "rgba(255, 77, 38, 0.2)",
                color: "var(--surface)",
                border: "1px solid rgba(255, 77, 38, 0.3)"
              }}
            >
              SpecMatrix Score: {bestProduct.score}/100
            </span>
          </div>
        )}
      </div>

      {/* Modern Product Hero Cards Grid (Revamped for Screenshot) */}
      <section className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {results.map((x) => {
            const isRankOne = x.rank === 1;
            const primaryImg =
              x.product.image ||
              x.product.images?.[0]?.url ||
              x.product.images?.[0] ||
              "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80";
            const isSaved = savedWishlist[x.product._id];
            const inCart = isProductInCart(x.product);

            return (
              <div
                key={x.product._id}
                className={`bg-white rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 relative ${
                  isRankOne
                    ? "border-2 border-north-orange-deep shadow-lg shadow-north-orange-deep/10 ring-4 ring-north-orange-deep/5"
                    : "border border-slate-200/90 hover:border-slate-300 shadow-sm hover:shadow-md"
                }`}
              >
                <div>
                  {/* Top Bar: Clean Rank Badge + Close Button */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold tracking-wide shadow-2xs ${
                        isRankOne
                          ? "bg-north-orange-deep text-white"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {isRankOne ? (
                        <Trophy className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                      )}
                      <span>
                        #{x.rank} RANK {isRankOne ? "· TOP VALUE" : ""}
                      </span>
                    </span>

                    <button
                      type="button"
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
                      onClick={() => removeMachine(x.product._id)}
                      title="Remove from comparison"
                      aria-label="Remove equipment"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Machinery Image Preview (clean contain, no distortion) */}
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-50 border border-slate-100 p-3 mb-3 relative flex items-center justify-center group">
                    <img
                      src={primaryImg}
                      alt={x.product.name}
                      loading="lazy"
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                          "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80";
                      }}
                    />
                    <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-white/95 text-slate-800 border border-slate-200 shadow-xs flex items-center gap-1 backdrop-blur-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-north-orange-deep" />
                      <span>{x.product.brand || "OEM Verified"}</span>
                    </span>
                  </div>

                  {/* Card Title & SKU */}
                  <div className="mb-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                      SKU:{" "}
                      {x.product.sku ||
                        (x.product._id ? `IM-${x.product._id.slice(-6).toUpperCase()}` : "IM-001")}
                    </span>
                    <Link
                      to={`/product/${x.product.slug || x.product._id}`}
                      className="text-base font-bold text-slate-900 hover:text-north-orange-deep transition-colors line-clamp-2 leading-snug text-decoration-none"
                    >
                      {x.product.name}
                    </Link>
                  </div>

                  {/* SpecMatrix Telemetry Gauge */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 mb-4">
                    <div className="flex items-baseline justify-between mb-1">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900">{x.score}</span>
                        <span className="text-xs font-semibold text-slate-400">/100</span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        SpecMatrix™ Index
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isRankOne
                            ? "bg-north-orange-deep"
                            : "bg-slate-600"
                        }`}
                        style={{ width: `${x.score}%` }}
                      />
                    </div>
                  </div>

                  {/* Price & Commercial Terms */}
                  <div className="mb-3">
                    <div className="text-2xl font-black text-slate-900 tracking-tight">
                      {fmt(x.price > 0 ? x.price : getDisplayPrice(x.product))}
                    </div>
                    <small className="text-[11px] text-slate-500 font-medium block mt-0.5">
                      Excl. GST · Pan-India Freight Covered
                    </small>
                    <div className="mt-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>
                          {x.product.stock > 0
                            ? "In Stock · Dispatches in 24h"
                            : "Standard OEM Lead Time (2-3 Weeks)"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Buyer CTA Row */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                      inCart
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                        : "bg-north-orange-deep hover:bg-north-charcoal text-white"
                    }`}
                    onClick={() =>
                      handleAddToCart(x.product, x.price > 0 ? x.price : getDisplayPrice(x.product))
                    }
                  >
                    {inCart ? (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSaved
                        ? "border-north-orange-deep bg-orange-50 text-north-orange-deep"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900"
                    }`}
                    onClick={() => handleSaveWishlist(x.product)}
                    title="Save to RFQ / Wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? "fill-north-orange-deep" : ""}`} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Modern Add Equipment Slot (if < 4 items) */}
          {results.length < 4 && (
            <div
              className="border-2 border-dashed border-slate-300 hover:border-north-orange-deep bg-slate-50/60 hover:bg-orange-50/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer group min-h-[380px] shadow-2xs"
              onClick={() => setShowAddModal(true)}
            >
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 group-hover:border-north-orange-deep group-hover:bg-north-orange-deep text-slate-400 group-hover:text-white flex items-center justify-center shadow-xs mb-3 transition-all duration-200 group-hover:scale-105">
                <Plus className="w-6 h-6" />
              </div>
              <strong className="text-base font-bold text-slate-900 mb-1">Add Equipment</strong>
              <p className="text-xs text-slate-500 max-w-[200px] mb-4 leading-relaxed">
                Evaluate up to 4 machines simultaneously in SpecMatrix.
              </p>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-slate-900 group-hover:bg-north-orange-deep text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Select Machine</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Visual Telemetry Radar & Comparative Score Breakdown */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 sm:p-6 mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
              TELEMETRY SCORECARD
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              Engineering Performance Telemetry
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Weighted Multi-Factor OEM Validation
          </span>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {TELEMETRY_METRICS.map((metric) => {
            const maxScore = Math.max(...results.map((r) => r.breakdown?.[metric.key] || 0));

            return (
              <div key={metric.key} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-north-orange-deep" />
                    </div>
                    <strong className="text-xs sm:text-sm font-bold text-slate-900">
                      {metric.label}
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 pl-9 leading-relaxed">{metric.desc}</p>
                </div>

                <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {results.map((r) => {
                    const val = r.breakdown?.[metric.key] || 0;
                    const isTop = val === maxScore && val > 0;

                    return (
                      <div
                        key={r.product._id}
                        className={`p-2.5 rounded-xl border transition-all ${
                          isTop
                            ? "bg-orange-50/30 border-orange-200"
                            : "bg-slate-50/60 border-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-semibold text-slate-700 truncate mr-1">
                            {r.product.name}
                          </span>
                          <span className="font-mono font-bold text-slate-900 shrink-0">
                            {val}/100
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isTop ? "bg-north-orange-deep" : "bg-slate-400"
                            }`}
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Comprehensive Tabular Specification Matrix */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden mb-8">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2 bg-slate-50/70">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
              PARAMETER SPEC MATRIX
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              Full Technical &amp; Operational Attributes
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {highlightDiffs && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Differences Highlighted
              </span>
            )}
            <span className="text-xs font-mono text-slate-400">Normalized Engineering Data</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-700">
                <th className="py-3 px-4 font-bold uppercase tracking-wider min-w-[220px]">
                  Engineering Attribute
                </th>
                {results.map((x) => (
                  <th key={x.product._id} className="py-3 px-4 min-w-[200px]">
                    <div className="font-bold text-slate-900">{x.product.name}</div>
                    <div className="text-[11px] font-bold text-north-orange-deep">
                      {fmt(x.price > 0 ? x.price : getDisplayPrice(x.product))}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* SECTION: Commercial & Procurement */}
              <tr className="bg-slate-100/80 font-bold text-slate-700">
                <td colSpan={results.length + 1} className="py-2.5 px-4 uppercase tracking-wider text-[11px]">
                  Commercial &amp; Procurement Terms
                </td>
              </tr>
              {(() => {
                const rows = [
                  { label: "Listed Price (excl. GST)", getVal: (p) => fmt(getDisplayPrice(p)) },
                  { label: "Manufacturer / Brand", getVal: (p) => p.brand || "OEM Verified" },
                  { label: "Catalog Model / SKU", getVal: (p) => p.sku || `IM-${p._id?.slice(-6).toUpperCase()}` },
                  { label: "Machinery Category", getVal: (p) => p.category || "Machinery" },
                  { label: "Pan-India Freight", getVal: () => "Covered / Direct Heavy Transit Telemetry" },
                  {
                    label: "OEM Factory Warranty",
                    getVal: (p) =>
                      getProductSpec(p, "Warranty") !== "—"
                        ? getProductSpec(p, "Warranty")
                        : "24 Months Comprehensive OEM"
                  },
                  {
                    label: "Stock & Dispatch Status",
                    getVal: (p) =>
                      p.stock > 0 ? "Immediate Dispatch (24-48h)" : "Made to Order (2-3 Weeks)"
                  }
                ];

                return rows.map((row) => {
                  const values = results.map((r) => row.getVal(r.product));
                  const isDiff = checkIsDifferent(values);
                  if (diffsOnly && !isDiff) return null;

                  return (
                    <tr
                      key={row.label}
                      className={highlightDiffs && isDiff ? "bg-amber-50/70 text-amber-950 font-bold" : "hover:bg-slate-50/60"}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        <div className="flex items-center justify-between">
                          <span>{row.label}</span>
                          {highlightDiffs && isDiff && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 ml-2">
                              DIFF
                            </span>
                          )}
                        </div>
                      </td>
                      {results.map((r, i) => (
                        <td key={r.product._id} className="py-3 px-4 text-slate-800">
                          {values[i]}
                        </td>
                      ))}
                    </tr>
                  );
                });
              })()}

              {/* SECTION: Core Engineering Specifications */}
              <tr className="bg-slate-100/80 font-bold text-slate-700">
                <td colSpan={results.length + 1} className="py-2.5 px-4 uppercase tracking-wider text-[11px]">
                  Core Engineering Specifications
                </td>
              </tr>
              {dynamicSpecKeys.map((key) => {
                const values = results.map((r) => getProductSpec(r.product, key));
                const isDiff = checkIsDifferent(values);
                if (diffsOnly && !isDiff) return null;

                return (
                  <tr
                    key={key}
                    className={highlightDiffs && isDiff ? "bg-amber-50/70 text-amber-950 font-bold" : "hover:bg-slate-50/60"}
                  >
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      <div className="flex items-center justify-between">
                        <span>{key}</span>
                        {highlightDiffs && isDiff && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 ml-2">
                            DIFF
                          </span>
                        )}
                      </div>
                    </td>
                    {results.map((r, i) => (
                      <td key={r.product._id} className="py-3 px-4 font-medium text-slate-900">
                        {values[i]}
                      </td>
                    ))}
                  </tr>
                );
              })}

              {/* SECTION: Protection & Compliance */}
              <tr className="bg-slate-100/80 font-bold text-slate-700">
                <td colSpan={results.length + 1} className="py-2.5 px-4 uppercase tracking-wider text-[11px]">
                  Protection, Environmental &amp; Compliance
                </td>
              </tr>
              {(() => {
                const envRows = [
                  { label: "Ingress Protection Rating", key: "Protection" },
                  { label: "Efficiency Classification", key: "Efficiency Class" },
                  { label: "Manufacturing Standards", key: "Standards" },
                  { label: "Operating Ambient Range", key: "Ambient Temperature" },
                  { label: "Duty Cycle Classification", key: "Duty Cycle" }
                ];

                return envRows.map((item) => {
                  const values = results.map((r) => getProductSpec(r.product, item.key));
                  const isDiff = checkIsDifferent(values);
                  if (diffsOnly && !isDiff) return null;

                  return (
                    <tr
                      key={item.label}
                      className={highlightDiffs && isDiff ? "bg-amber-50/70 text-amber-950 font-bold" : "hover:bg-slate-50/60"}
                    >
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        <div className="flex items-center justify-between">
                          <span>{item.label}</span>
                          {highlightDiffs && isDiff && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 ml-2">
                              DIFF
                            </span>
                          )}
                        </div>
                      </td>
                      {results.map((r, i) => (
                        <td key={r.product._id} className="py-3 px-4 text-slate-800">
                          {values[i]}
                        </td>
                      ))}
                    </tr>
                  );
                });
              })()}

              {/* Final Row: Procurement Action */}
              <tr className="bg-slate-50/60 font-bold">
                <td className="py-4 px-4 font-bold text-slate-900">Procurement Action</td>
                {results.map((r) => {
                  const inCart = isProductInCart(r.product);
                  return (
                    <td key={r.product._id} className="py-4 px-4">
                      <button
                        type="button"
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                          inCart
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-north-orange-deep hover:bg-north-charcoal text-white"
                        }`}
                        onClick={() =>
                          handleAddToCart(r.product, r.price > 0 ? r.price : getDisplayPrice(r.product))
                        }
                      >
                        {inCart ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>In Cart</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>Add to Cart</span>
                          </>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Add Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-north-orange-deep">
                  EXPAND MATRIX
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">Add Industrial Machine</h3>
              </div>
              <button
                type="button"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                onClick={() => setShowAddModal(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative mt-4 mb-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search catalog by model, brand, or category..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-north-orange-deep focus:ring-2 focus:ring-north-orange-deep/20 transition-all"
              />
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1 divide-y divide-slate-100">
              {loadingPicker ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  <div className="w-5 h-5 border-2 border-slate-300 border-t-north-orange-deep rounded-full animate-spin mx-auto mb-2" />
                  <span>Loading available equipment...</span>
                </div>
              ) : availablePickerProducts.length > 0 ? (
                availablePickerProducts.map((p) => (
                  <div
                    key={p._id}
                    className="pt-2.5 first:pt-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 p-1 shrink-0 overflow-hidden flex items-center justify-center">
                        <img
                          src={
                            p.image ||
                            p.images?.[0]?.url ||
                            p.images?.[0] ||
                            "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80"
                          }
                          alt=""
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{p.name}</h4>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {p.brand} · {p.category}
                        </span>
                        <span className="text-xs font-black text-north-orange-deep">
                          {fmt(getDisplayPrice(p))}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                      onClick={() => addMachine(p)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  No additional matching equipment found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Compare;
