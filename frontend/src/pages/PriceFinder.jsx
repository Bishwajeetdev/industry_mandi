import React, { useEffect, useRef, useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { fmt, getDisplayPrice } from "../utils/helpers";
import { notifyCartChanged } from "../utils/events";
import { addToCompareQueue } from "../utils/compareStorage";
import { SUPPORTED_PLATFORMS, detectPlatformClient } from "../utils/catalogData";
import Loading from "../components/common/Loading";
import ErrorState from "../components/common/ErrorState";
import {
  Search,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  SlidersHorizontal,
  ShoppingCart,
  Eye,
  Info,
  Globe,
  Tag,
  ArrowRight,
  TrendingDown,
  Layers,
  Check,
  ChevronDown,
  ChevronUp,
  Building2,
  AlertCircle,
  Copy,
  Cpu,
  HardDrive,
  Truck,
  RotateCcw,
  Scale
} from "lucide-react";

// Decode HTML entities (both named and numeric decimal/hex, e.g. &#44; -> ,)
function decodeHtml(html) {
  if (!html || typeof html !== "string") return html || "";
  return html
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}

// Clean extracted titles that might be raw URL slugs like "d 01dZs0Um"
function formatCleanTitle(extracted, url) {
  let name = decodeHtml(extracted?.name || "").trim();
  const isSlugToken =
    !name ||
    /^d\s+[a-z0-9_-]+$/i.test(name) ||
    /^[a-z0-9_-]{1,16}$/i.test(name) ||
    name.startsWith("d ") ||
    name.toLowerCase().startsWith("dp ");

  if (isSlugToken) {
    const brand = extracted?.brand || extracted?.specifications?.["Brand"] || "";
    const model =
      extracted?.model ||
      extracted?.specifications?.["Model"] ||
      extracted?.specifications?.["Operating System"] ||
      "";
    const category = extracted?.category || "";
    const ram = extracted?.specifications?.["RAM Memory Installed Size"] || "";
    const storage = extracted?.specifications?.["Memory Storage Capacity"] || "";

    if (brand || model) {
      const parts = [brand, model];
      if (ram || storage) {
        parts.push(`(${[ram, storage].filter(Boolean).join(" / ")})`);
      }
      if (category && category !== "Other" && category !== brand) {
        parts.push(`• ${category}`);
      }
      return parts.filter(Boolean).join(" ");
    }

    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^www\./, "");
      return `Product from ${host}`;
    } catch {
      return "External Product Specification";
    }
  }
  return name;
}

// Partition technical specs from return/policy information
function partitionSpecifications(specsObj) {
  const technical = [];
  const policies = [];

  for (const [rawKey, rawVal] of Object.entries(specsObj || {})) {
    const key = decodeHtml(rawKey);
    const val = decodeHtml(String(rawVal));
    const keyLower = key.toLowerCase();

    const isPolicy =
      keyLower.includes("return") ||
      keyLower.includes("replacement") ||
      keyLower.includes("defective") ||
      keyLower.includes("damage") ||
      keyLower.includes("delivery") ||
      keyLower.includes("missing item") ||
      keyLower.includes("policy");

    if (isPolicy) {
      policies.push({ key, val });
    } else {
      technical.push({ key, val });
    }
  }

  return { technical, policies };
}

// Filter scraper stop words and noise from keywords
function filterKeywords(keywords, title) {
  const stopWords = new Set([
    "replacement",
    "period",
    "days",
    "from",
    "delivery",
    "item",
    "items",
    "defective",
    "wrong",
    "missing",
    "physical",
    "damage",
    "reason",
    "with",
    "for",
    "the",
    "and",
    "type",
    "jack",
    "online",
    "buy",
    "price",
    "india",
    "shop",
    "http",
    "https",
    "www",
    "com",
    "dp",
    "gp",
    "d"
  ]);

  const cleanList = [];
  const seen = new Set();

  for (const kw of keywords || []) {
    const raw = decodeHtml(String(kw)).trim();
    const lower = raw.toLowerCase();
    if (
      lower.length < 2 ||
      stopWords.has(lower) ||
      /^\d+$/.test(lower) ||
      /^[a-z0-9]{8,15}$/i.test(lower) ||
      seen.has(lower)
    ) {
      continue;
    }
    seen.add(lower);
    cleanList.push(raw);
  }

  return cleanList;
}

function PfAvailBadge({ av }) {
  if (!av || av === "check_live") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        <span>Check Live</span>
      </span>
    );
  }
  if (av === "In Stock" || av === "available" || av === "in_stock") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span>In Stock</span>
      </span>
    );
  }
  if (av === "Limited" || av === "limited") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        <span>Limited</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      <span>Out of Stock</span>
    </span>
  );
}

// Exact Matched Card
function PfMatchedCard({ product, pastedPrice }) {
  const primary = (product.images || []).find((x) => x.isPrimary) || (product.images || [])[0];
  const image = typeof primary === "string" ? primary : primary?.url;
  const fallback =
    "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80";
  const specs = { ...(product.specifications || {}), ...(product.technicalSpecifications || {}) };
  const specEntries = Object.entries(specs).slice(0, 6);

  const mandiPrice = product.price != null ? Number(product.price) : null;
  const extPrice = pastedPrice != null && pastedPrice > 0 ? Number(pastedPrice) : null;
  const savings = extPrice && mandiPrice && extPrice > mandiPrice ? extPrice - mandiPrice : null;

  return (
    <div className="bg-white rounded-2xl border-2 border-emerald-500/80 shadow-md p-5 sm:p-6 mb-6 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Industry Mandi catalog match</span>
        </span>
        {savings && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-north-orange-deep/10 text-north-orange-deep border border-north-orange-deep/20">
            <TrendingDown className="w-3.5 h-3.5" /> Listed price difference {fmt(savings)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-4 items-center">
        <div className="md:col-span-4 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
          <img
            src={image || fallback}
            alt={product.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = fallback;
            }}
          />
        </div>

        <div className="md:col-span-8 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              {product.brand || "Industrial OEM"} • SKU: {product.sku || "IM-CATALOG"}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-3">
              {product.name}
            </h2>

            {/* Price Comparison Grid */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-4">
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Industry Mandi listed price
                </span>
                <strong className="text-lg sm:text-xl font-black text-emerald-600">
                  {mandiPrice ? fmt(mandiPrice) : "Price on Request"}
                </strong>
                <span className="text-[10px] text-slate-400 block mt-0.5">Excl. GST • Tax Invoice</span>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Pasted External Price
                </span>
                <strong className="text-base sm:text-lg font-bold text-slate-500">
                  {extPrice ? fmt(extPrice) : "Not Disclosed"}
                </strong>
                <span className="text-[10px] text-slate-400 block mt-0.5">Third-party site</span>
              </div>
            </div>

            {/* Spec chips */}
            {specEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {specEntries.map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    <span className="text-slate-500 mr-1">{k}:</span>
                    <span className="font-semibold text-slate-900">{decodeHtml(String(v))}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={`/product/${product.slug || product._id}`}
              className="px-4 py-2 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white font-bold text-xs shadow-xs flex items-center gap-1.5 text-decoration-none"
            >
              <Eye className="w-4 h-4" />
              <span>View Product Specifications</span>
            </Link>
            <button
              type="button"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
              onClick={() => {
                const cart = JSON.parse(localStorage.getItem("cart") || "[]");
                if (!cart.find((x) => String(x._id) === String(product._id))) {
                  localStorage.setItem("cart", JSON.stringify([...cart, { ...product, quantity: 1 }]));
                  notifyCartChanged();
                }
              }}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Redesigned Submitted Product Details Card
function PfSubmittedProductDetails({ data, url }) {
  const extracted = data?.extracted || {};
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [showAllKeywords, setShowAllKeywords] = useState(false);
  const [copied, setCopied] = useState(false);

  const cleanTitle = formatCleanTitle(extracted, url);
  const submittedUrl = data?.submittedUrl || url;

  // Split specifications into technical hardware and warranty/return policies
  const { technical, policies } = partitionSpecifications(extracted.specifications);

  // Clean, high-value keywords without scraper noise
  const cleanKeywords = filterKeywords(extracted.keywords, cleanTitle);

  const domain = (() => {
    try {
      return new URL(submittedUrl).hostname.replace(/^www\./, "");
    } catch {
      return "External Source";
    }
  })();

  const platformMatch = detectPlatformClient(submittedUrl);

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(submittedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const visibleSpecs = showAllSpecs ? technical : technical.slice(0, 6);
  const visibleKeywords = showAllKeywords ? cleanKeywords : cleanKeywords.slice(0, 8);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 mb-6">
      {/* Top Header Ribbon */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Link Analyzed by Industry Mandi
          </span>
          {platformMatch && (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white ml-1"
              style={{ backgroundColor: "var(--charcoal)" }}
            >
              <span aria-hidden="true" className="w-2 h-2" style={{backgroundColor:platformMatch.color}}/>
              {platformMatch.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            title="Copy URL"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy Link</span>
              </>
            )}
          </button>
          <a
            href={submittedUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors text-decoration-none shadow-2xs"
          >
            <span>Visit Source</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </a>
        </div>
      </div>

      {/* Main Identified Title & Metadata */}
      <div className="mt-4 mb-5">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {extracted.brand && (
            <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-900 text-white">
              {extracted.brand}
            </span>
          )}
          {extracted.category && extracted.category !== "Other" && (
            <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
              {extracted.category}
            </span>
          )}
          <span className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
            Domain: {domain}
          </span>
        </div>

        <h2 className="text-lg sm:text-2xl font-black text-slate-900 leading-snug tracking-tight">
          {cleanTitle}
        </h2>
        <div className="text-[11px] font-mono text-slate-500 truncate max-w-xl mt-1">
          {submittedUrl}
        </div>
      </div>

      {/* Recognized Attributes 4-Tile Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-5">
        {[
          ["Platform Domain", domain],
          ["Brand / OEM", extracted.brand || technical.find((s) => s.key === "Brand")?.val || "—"],
          [
            "Operating System / Type",
            extracted.model || technical.find((s) => s.key === "Operating System")?.val || "—"
          ],
          [
            "Memory / Configuration",
            [
              technical.find((s) => s.key.includes("RAM"))?.val,
              technical.find((s) => s.key.includes("Storage"))?.val
            ]
              .filter(Boolean)
              .join(" / ") || "Standard Spec"
          ]
        ].map(([label, val]) => (
          <div key={label} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
              {label}
            </span>
            <div className="text-xs font-bold text-slate-900 truncate">{val}</div>
          </div>
        ))}
      </div>

      {/* Structured Technical Specifications Sheet (Replaces grey pill wall) */}
      {technical.length > 0 && (
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-north-orange-deep" />
              <span>Extracted Technical Specifications ({technical.length})</span>
            </h3>
            {technical.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllSpecs(!showAllSpecs)}
                className="text-xs font-semibold text-north-orange-deep hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{showAllSpecs ? "Show Less" : `View All (${technical.length})`}</span>
                {showAllSpecs ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100 shadow-2xs">
            {visibleSpecs.map((spec, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 p-3 text-xs gap-1 sm:gap-4 bg-white even:bg-slate-50/60"
              >
                <div className="sm:col-span-4 font-semibold text-slate-600 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                  <span>{spec.key}</span>
                </div>
                <div className="sm:col-span-8 font-medium text-slate-900 break-words">
                  {spec.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fulfillment, Return & Warranty Terms (Clean Trust Ribbon) */}
      {policies.length > 0 && (
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              Platform Delivery &amp; Return Terms:
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            {policies.map((p, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-medium"
              >
                <span className="text-slate-500">{p.key}:</span>
                <span className="text-slate-900 font-semibold">{p.val}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filtered Component Keywords (Subtle Micro-Chips) */}
      {cleanKeywords.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Recognized Hardware Tags
            </span>
            {cleanKeywords.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAllKeywords(!showAllKeywords)}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {showAllKeywords ? "Show fewer" : `+${cleanKeywords.length - 8} more`}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleKeywords.map((kw, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/70"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PriceFinder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [url, setUrl] = useState(searchParams.get("url") || "");
  const [detectedPlatform, setDetectedPlatform] = useState(null);
  const [state, setState] = useState({ loading: false, error: "", data: null });
  const [requestState, setRequestState] = useState({ saving: false, message: "", error: "" });

  const matchingCatalogRef = useRef(null);

  useEffect(() => {
    setDetectedPlatform(url.trim() ? detectPlatformClient(url) : null);
  }, [url]);

  const search = async (e) => {
    if (e) e.preventDefault();
    if (!url.trim()) return;
    setState({ loading: true, error: "", data: null });
    try {
      const r = await api.post("/price-finder", { url: url.trim() });
      setState({ loading: false, error: "", data: r.data.data });
    } catch (err) {
      setState({
        loading: false,
        error: err.response?.data?.message || err.message || "Failed to look up product link.",
        data: null
      });
    }
  };

  const requestProduct = async () => {
    if (!state.data?.extracted) return;
    setRequestState({ saving: true, message: "", error: "" });
    try {
      const response = await api.post("/price-finder/requests", {
        url: url.trim(),
        extracted: state.data.extracted
      });
      setRequestState({
        saving: false,
        message: response.data.message || "Product procurement request submitted to our vendor desk.",
        error: ""
      });
    } catch (err) {
      setRequestState({
        saving: false,
        message: "",
        error: err.response?.data?.message || "Could not submit the request."
      });
    }
  };

  const hasExternal = state.data?.offers?.some(o => o.source === "external");
  const bestPrice = state.data?.offers?.[0]?.total;
  const fmtPrice = (p) => (p != null ? `₹${Number(p).toLocaleString("en-IN")}` : "—");

  return (
    <div className="finder-page bg-north-bg text-slate-800 antialiased min-h-screen pb-36">
      {/* Hero Section */}
      <section className="market-intro finder-intro bg-north-charcoal">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-north-orange-deep/10 text-north-orange-deep border border-north-orange-deep/30 mb-4">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Industrial product search</span>
          </div>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-white mb-3">
            Paste a product link to compare prices
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto mb-8 leading-relaxed">
            Compare industrial products across Industry Mandi and available Google Shopping India listings.
          </p>

          {/* Search Form */}
          <form onSubmit={search} className="nl-finder max-w-2xl mx-auto relative group">
            <div className="relative flex items-center">
              {detectedPlatform && (
                <div className="absolute left-3.5 flex items-center gap-1.5 z-10 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold shadow-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: detectedPlatform.color }}
                  />
                  <span className="text-white text-[11px]">{detectedPlatform.name}</span>
                </div>
              )}
              <input
                aria-label="Product URL"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste URL here: https://www.amazon.in/dp/... or https://amzn.in/..."
                className={`w-full h-12 sm:h-14 rounded-2xl border text-sm focus:outline-none focus:border-north-orange-deep focus:ring-2 focus:ring-north-orange-deep/20 transition-all ${
                  detectedPlatform ? "pl-36 pr-32" : "pl-4 pr-32"
                }`}
                required
              />
              <button
                type="submit"
                disabled={state.loading}
                className="absolute right-2 h-9 sm:h-10 px-4 sm:px-5 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                {state.loading ? (
                  <>
                    <span className="w-3.5 h-3.5 im-spinner animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Benchmark</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Supported Platforms Chips */}
          <div className="finder-platforms flex flex-wrap items-center justify-center gap-2 mt-6">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Supported Platforms:</span>
            {SUPPORTED_PLATFORMS.map((p) => {
              const isActive = detectedPlatform?.id === p.id;
              return (
                <span
                  key={p.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    isActive
                      ? "bg-slate-800 border-north-orange-deep text-white shadow-xs"
                      : "bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span>{p.name}</span>
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Workspace */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Error Notification */}
        {state.error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2 mb-6">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Loading State */}
        {state.loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
            <Loading label="Checking the product page, catalog and marketplace listings…" />
          </div>
        )}

        {/* Results Presentation */}
        {state.data && !state.loading && (
          <div className="space-y-6">
            {/* Extracted Details Card (Screenshot 1 overhaul) */}
            <PfSubmittedProductDetails data={state.data} url={state.data.submittedUrl} />
            {[state.data.extractionWarning, state.data.catalogWarning, state.data.marketplaceWarning].filter(Boolean).map(message => (
              <p key={message} role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{message}</p>
            ))}

            {/* Extraction Failure Case */}
            {state.data.extractionStatus === "failed" ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-900">
                  Unable to parse product details from this link
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {state.data.extractionError?.message ||
                    "This URL may be protected by anti-bot checks or lacks schema markup. You can submit it to our procurement team for manual quotation."}
                </p>
              </div>
            ) : state.data.matched ? (
              /* Exact Match Card */
              <PfMatchedCard product={state.data.matched} pastedPrice={state.data.extractionSource === "catalog_direct" ? null : state.data.extracted?.price} />
            ) : state.data.similar?.length > 0 ? (
              /* Modern Catalog Match Banner (Replaces clunky blue alert box from Screenshot 2) */
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-white to-sky-50 border border-emerald-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900">
                        {state.data.similar.length} Similar catalog products
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Compare specs
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      These products may differ in model or specifications.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    matchingCatalogRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs shrink-0 cursor-pointer flex items-center gap-1.5 self-stretch sm:self-auto justify-center"
                >
                  <span>View Alternatives</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              /* No Catalog Match Banner */
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
                <Search className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-900">
                  No matching Industry Mandi product found
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto mb-4">
                  You can request a quote for this product.
                </p>
                {requestState.message ? (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold max-w-md mx-auto">
                    {requestState.message}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={requestProduct}
                    disabled={requestState.saving}
                    className="px-5 py-2.5 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Request Custom OEM Quote for this Item</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Price Comparison Section (Replaces the peach box & squished table from Screenshot 2) */}
            {state.data.offers?.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2 bg-slate-50/70">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-north-orange-deep" />
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                      Price comparison
                    </h3>
                  </div>
                  {bestPrice && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Lowest with known fees: {fmtPrice(bestPrice)} · {state.data.offers[0].platform}</span>
                    </span>
                  )}
                </div>

                {/* Mobile View: Stacked Cards (< 768px) - Eliminates cramped table columns */}
                <div className="block md:hidden divide-y divide-slate-100">
                  {state.data.offers.map((offer, idx) => (
                    <div key={idx} className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: offer.platform_color || "#ff4d26" }}
                          />
                          <span className="text-sm font-bold text-slate-900">{offer.platform}</span>
                          {offer.source === "internal" && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Direct OEM
                            </span>
                          )}
                        </div>
                        <PfAvailBadge av={offer.availability} />
                      </div>

                      <div className="flex items-baseline justify-between bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Fulfillment Tier
                          </span>
                          <span className="text-xs font-semibold text-slate-800">{offer.seller}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Rate
                          </span>
                          {offer.fetch_required ? (
                            <span className="text-xs font-semibold text-slate-500">Visit Site for Live Rate</span>
                          ) : (
                            <span className="text-lg font-black text-emerald-600">
                              {fmtPrice(offer.price)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5 text-slate-400" />
                          <span>{offer.shipping == null ? "Shipping unknown" : offer.shipping === 0 ? "Free Shipping" : fmtPrice(offer.shipping) + " shipping"}</span>
                        </span>
                        <a
                          href={
                            offer.url.startsWith("http")
                              ? offer.url
                              : `${window.location.origin}${offer.url}`
                          }
                          target={offer.source === "external" ? "_blank" : "_self"}
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold text-decoration-none shadow-xs flex items-center gap-1.5 transition-colors"
                        >
                          <span>{offer.source === "internal" ? "Procure Direct" : "View on Site"}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop View: Full Data Table (>= 768px) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                      <tr>
                        <th className="py-3.5 px-4">Platform</th>
                        <th className="py-3.5 px-4">Seller Tier</th>
                        <th className="py-3.5 px-4">Verified Rate</th>
                        <th className="py-3.5 px-4">Availability</th>
                        <th className="py-3.5 px-4">Freight</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.data.offers.map((offer, idx) => (
                        <tr
                          key={idx}
                          className={idx === 0 && offer.total != null ? "bg-emerald-50/40" : "hover:bg-slate-50/60"}
                        >
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: offer.platform_color || "#ff4d26" }}
                              />
                              <span>{offer.platform}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">{offer.seller}</td>
                          <td className="py-3.5 px-4">
                            {offer.fetch_required ? (
                              <span className="text-slate-400 font-medium">Visit site →</span>
                            ) : (
                              <span className="font-black text-slate-900 text-sm">
                                {fmtPrice(offer.price)}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <PfAvailBadge av={offer.availability} />
                          </td>
                          <td className="py-3.5 px-4 text-slate-500">
                            {offer.shipping === 0 ? (
                              <span className="text-emerald-600 font-semibold">Free</span>
                            ) : (
                              offer.shipping == null ? "Unknown" : fmtPrice(offer.shipping)
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <a
                              href={
                                offer.url.startsWith("http")
                                  ? offer.url
                                  : `${window.location.origin}${offer.url}`
                              }
                              target={offer.source === "external" ? "_blank" : "_self"}
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-north-orange-deep hover:bg-north-charcoal text-white font-bold text-xs text-decoration-none shadow-2xs transition-colors"
                            >
                              <span>{offer.source === "internal" ? "Procure" : "View"}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Subtle Disclaimer Footnote (Replaces the intrusive peach box) */}
                {hasExternal && (
                  <div className="p-3.5 bg-slate-50/80 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-2">
                    <Info className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Ranking includes known shipping only. Check the model, availability and final price with the seller.
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Direct OEM Alternatives in Our Catalog (Screenshot 2 bottom overhaul) */}
            {state.data.similar?.length > 0 && (
              <div ref={matchingCatalogRef} className="space-y-4 pt-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
                    Industry Mandi catalog
                  </span>
                  <h3 className="text-lg sm:text-2xl font-black text-slate-900 mt-0.5 tracking-tight">
                    Similar products
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Compare the model and specifications before ordering.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {state.data.similar.map((p) => {
                    const img = (p.images || [])[0];
                    const imgUrl = typeof img === "string" ? img : img?.url;
                    const fallback =
                      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80";

                    return (
                      <div
                        key={p._id}
                        className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-lg transition-all p-4 flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 mb-3 relative">
                            <img
                              src={imgUrl || fallback}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = fallback;
                              }}
                            />
                            {p.confidence && (
                              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white shadow-xs">
                                {p.confidence}% Match
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            {p.brand || "Industrial OEM"}
                          </div>
                          <Link
                            to={`/product/${p.slug || p._id}`}
                            className="text-sm font-bold text-slate-900 hover:text-north-orange-deep transition-colors line-clamp-2 mt-0.5 mb-2 text-decoration-none"
                          >
                            {p.name}
                          </Link>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <div>
                            <div className="text-base font-black text-slate-900">
                              {p.price > 0 ? fmt(p.price) : "Price on Request"}
                            </div>
                            <span className="text-[10px] text-slate-400">Catalog price</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => addToCompareQueue(p)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-north-orange-deep hover:bg-slate-50 transition-colors cursor-pointer"
                              title="Compare"
                            >
                              <Scale className="w-4 h-4" />
                            </button>
                            <Link
                              to={`/product/${p.slug || p._id}`}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold text-decoration-none shadow-2xs"
                            >
                              Details
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pre-Search Feature Cards */}
        {!state.data && !state.loading && !state.error && (
          <div className="finder-tips">
            {[
              {
                icon: Globe,
                title: "Paste a product link",
                body: "Use a public product page with a model number or a descriptive URL."
              },
              {
                icon: Search,
                title: "Instant Spec Extraction",
                body: "Engine parses model, horsepower, voltage, and dimensions against our master catalog."
              },
              {
                icon: SlidersHorizontal,
                title: "Unified Price Benchmarking",
                body: "Compare listed prices and known shipping costs."
              },
              {
                icon: ShieldCheck,
                title: "Check availability",
                body: "Open a listing to confirm the current stock and price."
              }
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col items-start"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-50 text-north-orange-deep border border-slate-100 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mb-1">{card.title}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{card.body}</p>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default PriceFinder;
