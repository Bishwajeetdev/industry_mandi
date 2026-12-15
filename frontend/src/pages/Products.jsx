import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/api";
import ProductCard from "../components/cards/ProductCard";
import Loading from "../components/common/Loading";
import ErrorState from "../components/common/ErrorState";
import EmptyState from "../components/ui/EmptyState";
import { INDUSTRIAL_CATALOG } from "../utils/catalogData";
import { addToCompareQueue, removeFromCompareQueue, clearCompareQueue } from "../utils/compareStorage";
import {
  Search,
  Filter,
  X,
  SlidersHorizontal,
  LayoutGrid,
  List,
  ShieldCheck,
  ArrowRight,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Check
} from "lucide-react";

function Products() {
  const fallbackProducts = INDUSTRIAL_CATALOG;

  const [state, setState] = useState({
    loading: true,
    items: [],
    facets: { categories: [], brands: [] },
    error: "",
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [chosen, setChosen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("compareProducts") || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    const syncSelection = event => setChosen(event.detail?.products || []);
    window.addEventListener("compare-updated", syncSelection);
    return () => window.removeEventListener("compare-updated", syncSelection);
  }, []);
  const [compareMessage, setCompareMessage] = useState("");
  const [priceError, setPriceError] = useState("");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'
  const [sortBy, setSortBy] = useState("recommended");

  const selectedCategory = searchParams.get("category") || "";
  const selectedBrand = searchParams.get("brand") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";

  const load = (
    nextQuery = query,
    nextCategory = selectedCategory,
    nextBrand = selectedBrand,
    nextMinPrice = minPrice,
    nextMaxPrice = maxPrice
  ) => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    api
      .get("/products", {
        params: {
          ...(nextQuery.trim() ? { q: nextQuery.trim() } : {}),
          ...(nextCategory ? { category: nextCategory } : {}),
          ...(nextBrand ? { brand: nextBrand } : {}),
          ...(nextMinPrice ? { minPrice: nextMinPrice } : {}),
          ...(nextMaxPrice ? { maxPrice: nextMaxPrice } : {}),
        },
      })
      .then((r) =>
        setState({
          loading: false,
          items: Array.isArray(r.data?.data?.items) ? r.data.data.items : [],
          facets: r.data?.data?.filters || { categories: [], brands: [] },
          error: "",
        })
      )
      .catch((error) =>
        setState({
          loading: false,
          items: [],
          facets: { categories: [], brands: [] },
          error: error.response?.data?.message || error.message,
        })
      );
  };

  useEffect(() => {
    const nextQuery = searchParams.get("q") || "";
    const nextCategory = searchParams.get("category") || "";
    const nextBrand = searchParams.get("brand") || "";
    const nextMinPrice = searchParams.get("minPrice") || "";
    const nextMaxPrice = searchParams.get("maxPrice") || "";
    setQuery(nextQuery);
    load(nextQuery, nextCategory, nextBrand, nextMinPrice, nextMaxPrice);
  }, [searchParams]);

  const updateFilters = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key)
    );
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams({});

  const toggle = (p) => {
    if (chosen.length > 0 && chosen[0].category !== p.category) {
      setCompareMessage(
        `Comparison requires matching category. Currently comparing "${chosen[0].category}".`
      );
      setTimeout(() => setCompareMessage(""), 4000);
      return;
    }
    setCompareMessage("");
    if (chosen.some(item => item._id === p._id)) {
      removeFromCompareQueue(p._id);
    } else {
      addToCompareQueue(p);
    }
  };

  const hasFilters = Boolean(
    query.trim() || selectedCategory || selectedBrand || minPrice || maxPrice
  );
  const safeFallback = Array.isArray(fallbackProducts) ? fallbackProducts : [];
  let displayItems =
    (state.items && state.items.length > 0) || hasFilters
      ? state.items || []
      : safeFallback;

  // Client-side sorting when applicable
  if (sortBy === "price-low") {
    displayItems = [...displayItems].sort((a, b) => (a.price || 0) - (b.price || 0));
  } else if (sortBy === "price-high") {
    displayItems = [...displayItems].sort((a, b) => (b.price || 0) - (a.price || 0));
  } else if (sortBy === "rating") {
    displayItems = [...displayItems].sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  const categories = state.facets?.categories?.length
    ? state.facets.categories
    : [...new Set(safeFallback.map((p) => p?.category).filter(Boolean))].sort();

  const brands = state.facets?.brands?.length
    ? state.facets.brands
    : [...new Set(safeFallback.map((p) => p?.brand).filter(Boolean))].sort();

  const groupedProducts = (displayItems || []).reduce((groups, product) => {
    if (!product) return groups;
    const cat = product.category || "General Machinery";
    (groups[cat] ||= []).push(product);
    return groups;
  }, {});

  return (
    <div className="catalog-page bg-north-bg min-h-screen text-slate-800 antialiased pb-20">
      {/* Page Header */}
      <section className="market-intro catalog-intro bg-north-charcoal">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Link to="/" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
              Home
            </Link>
            <span>/</span>
            <span className="text-amber-400 font-medium">Industrial Catalog</span>
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                Explore Industrial Machinery &amp; Equipment
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed">
                Direct OEM procurement, verified manufacturer pricing, and benchmark telemetry across motors, CNCs, pumps, and automation equipment.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg self-start md:self-auto">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{displayItems.length} Verified SKUs Available</span>
            </div>
          </div>

          {/* Quick Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilters({ q: query.trim() });
            }}
            className="catalog-search flex items-center relative group"
          >
            <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none group-focus-within:text-north-orange-deep transition-colors" />
            <input
              type="text"
              aria-label="Search catalog"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by machine model, OEM, 15kW IE3 Motor, Haas CNC, ABB VFD, SKU..."
              className="w-full h-12 pl-12 pr-28 rounded-xl border text-sm focus:outline-none focus:border-north-orange-deep focus:ring-2 focus:ring-north-orange-deep/20 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  updateFilters({ q: "" });
                }}
                className="absolute right-24 p-1.5 text-slate-400 hover:text-white transition-colors"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 h-8 px-4 rounded-lg bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold transition-all shadow-xs"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main Catalog Workspace */}
      <div className="container mx-auto px-4 py-8">
        {/* Active Filter Chips & View Controls */}
        <div className="catalog-toolbar flex flex-wrap items-center justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 shadow-2xs hover:bg-slate-50"
            >
              <Filter className="w-3.5 h-3.5 text-north-orange-deep" />
              <span>Filters {hasFilters && "•"}</span>
            </button>

            {/* Active Chips */}
            {selectedCategory && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-800 border border-sky-200">
                <span>Category: {selectedCategory}</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ category: "" })}
                  className="hover:text-sky-950"
                  aria-label="Remove category filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {selectedBrand && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                <span>Brand: {selectedBrand}</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ brand: "" })}
                  className="hover:text-amber-950"
                  aria-label="Remove brand filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {(minPrice || maxPrice) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300">
                <span>
                  Price: ₹{minPrice || "0"} - ₹{maxPrice || "Any"}
                </span>
                <button
                  type="button"
                  onClick={() => updateFilters({ minPrice: "", maxPrice: "" })}
                  className="hover:text-slate-950"
                  aria-label="Remove price filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold ml-2"
              >
                Reset All
              </button>
            )}
          </div>

          {/* Sort & Grid/List Controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">Sort:</span>
              <select
                aria-label="Sort equipment"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep"
              >
                <option value="recommended">Recommended</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated OEM</option>
              </select>
            </div>

            <div className="hidden sm:flex items-center bg-white border border-slate-300 rounded-lg p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === "grid" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
                }`}
                title="Grid View"
                aria-label="Grid View" aria-pressed={viewMode === "grid"}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === "list" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
                }`}
                title="List View"
                aria-label="List View" aria-pressed={viewMode === "list"}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Warning Notification if comparison category mismatch */}
        {compareMessage && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center justify-between">
            <span>{compareMessage}</span>
            <button
              type="button"
              onClick={() => setCompareMessage("")}
              className="text-amber-800 hover:text-amber-950"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Layout: Sidebar + Product Grid */}
        <div className="catalog-layout">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs sticky top-24 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-north-orange-deep" />
                <h3 className="text-sm font-bold text-slate-900">Refine Catalog</h3>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-north-orange-deep hover:underline font-semibold"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Equipment Category
              </label>
              <select
                aria-label="Equipment category"
                value={selectedCategory}
                onChange={(e) => updateFilters({ category: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep"
              >
                <option value="">All Categories ({categories.length})</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Manufacturer / Brand
              </label>
              <select
                aria-label="Manufacturer or brand"
                value={selectedBrand}
                onChange={(e) => updateFilters({ brand: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-north-orange-deep/20 focus:border-north-orange-deep"
              >
                <option value="">All Brands ({brands.length})</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range Filter Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const min = form.get("minPrice")?.trim() || "";
                const max = form.get("maxPrice")?.trim() || "";
                if (min && max && Number(min) > Number(max)) {
                  setPriceError("Min price cannot exceed max price.");
                  return;
                }
                setPriceError("");
                updateFilters({ minPrice: min, maxPrice: max });
              }}
              className="space-y-3 pt-2 border-t border-slate-100"
            >
              <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                Price Range (₹)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="minPrice"
                  type="number"
                  min="0"
                  defaultValue={minPrice}
                  placeholder="Min"
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                />
                <input
                  name="maxPrice"
                  type="number"
                  min="0"
                  defaultValue={maxPrice}
                  placeholder="Max"
                  className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                />
              </div>
              {priceError && <p className="text-[11px] text-red-600 font-medium">{priceError}</p>}
              <button
                type="submit"
                className="w-full h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Price Range</span>
              </button>
            </form>
          </aside>

          {/* Product Results */}
          <section className="catalog-results">
            {state.loading ? (
              <div className="p-12 text-center">
                <Loading label="Searching verified industrial catalog..." />
              </div>
            ) : state.error ? (
              <ErrorState message={state.error} onRetry={load} />
            ) : !displayItems.length ? (
              <EmptyState
                icon={Search}
                title="No matching industrial equipment found"
                description="We couldn't find any products matching your specific filters. Try searching for broader terms or clearing filter criteria."
                actionLabel="Reset Filters"
                onAction={clearFilters}
              />
            ) : (
              <div className="catalog-groups">
                {Object.entries(groupedProducts).map(([category, prods]) => (
                  <div key={category} className="catalog-group">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          SECTOR SPECIFICATION
                        </span>
                        <h2 className="text-lg font-bold text-slate-900">{category}</h2>
                      </div>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                        {prods.length} Units
                      </span>
                    </div>

                    <div
                      className={
                        viewMode === "grid"
                          ? "catalog-grid"
                          : "catalog-list"
                      }
                    >
                      {prods.map((product) => (
                        <ProductCard
                          key={product._id}
                          product={product}
                          selectable
                          chosen={chosen.some((x) => x._id === product._id)}
                          onToggle={toggle}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Floating Bottom Comparison Bar (shows when items chosen) */}
      {chosen.length >= 2 && (
        <div className="catalog-compare-bar fixed bottom-6 inset-x-4 max-w-xl mx-auto z-40 bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-4 animate-slide-up">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-north-orange-deep text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {chosen.length}
            </span>
            <div className="text-xs">
              <div className="font-bold text-white">SpecMatrix Ready</div>
              <div className="text-[11px] text-slate-400">{chosen[0].category} models queued</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompareQueue}
              className="p-1.5 text-slate-400 hover:text-white transition-colors text-xs"
              title="Clear selection"
            >
              Clear
            </button>
            <Link
              to={`/compare?ids=${chosen.map((p) => p._id).join(",")}`}
              className="px-4 py-2 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 text-decoration-none"
            >
              <span>Compare SpecMatrix</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Mobile Filters Slide-Out Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div role="dialog" aria-label="Refine equipment" aria-modal="true" className="relative w-full max-w-xs bg-white h-full shadow-2xl p-5 flex flex-col z-10 animate-slide-up">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Refine Equipment</h3>
              <button
                aria-label="Close dialog" type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  Category
                </label>
                <select
                  aria-label="Equipment category"
                  value={selectedCategory}
                  onChange={(e) => updateFilters({ category: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  Brand / OEM
                </label>
                <select
                  aria-label="Manufacturer or brand"
                  value={selectedBrand}
                  onChange={(e) => updateFilters({ brand: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs"
                >
                  <option value="">All Brands</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setMobileFilterOpen(false);
                }}
                className="flex-1 h-10 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 h-10 rounded-xl bg-north-orange-deep text-white text-xs font-semibold"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
