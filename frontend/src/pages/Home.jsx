import React, { useEffect, useRef, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import { fmt, getDisplayPrice } from "../utils/helpers";
import { notifyCartChanged, notifyWishlistChanged } from "../utils/events";
import { addToCompareQueue } from "../utils/compareStorage";
import { INDUSTRIAL_CATALOG } from "../utils/catalogData";
import useProducts from "../hooks/useProducts";
import industrialPlantHero from "../assets/industrial-plant-hero.jpg";
import ProductCard from "../components/cards/ProductCard";
import MarketFooter from "../components/common/MarketFooter";
import {
  ShieldCheck,
  Zap,
  Truck,
  Calculator,
  Cpu,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Search,
  Building2,
  BadgeCheck,
  TrendingUp,
  FileCheck,
  ChevronDown,
  Layers,
  Sparkles
} from "lucide-react";

function Home() {
  const state = useProducts();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Trending");
  const [notice, setNotice] = useState("");
  const categoryRailRef = useRef(null);
  const productRailRef = useRef(null);

  const scrollRail = (ref, direction) => {
    if (ref.current) {
      const scrollAmount = direction === "left" ? -340 : 340;
      ref.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const FALLBACK_IMAGES = [
    "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1565043589221-1a6fd9ae45c7?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1581092334651-ddf26d9a09d0?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
  ];

  const fallbackProducts = INDUSTRIAL_CATALOG;
  const products = state.items.length
    ? state.items.map((product, index) => {
        const rawImg = product.images?.[0]?.url || product.images?.[0] || product.image;
        const validImg =
          rawImg && !rawImg.includes("photo-1581092335397-9583fe92d232")
            ? rawImg
            : FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
        return {
          ...product,
          image: validImg,
          price: product.price || fallbackProducts[index % fallbackProducts.length].price,
          oldPrice: product.oldPrice || fallbackProducts[index % fallbackProducts.length].oldPrice,
          badge: index % 3 === 0 ? "OEM VERIFIED" : "IN STOCK",
        };
      })
    : fallbackProducts;

  const categories = useMemo(() => {
    const unique = [
      ...new Set(
        products.map((p) => String(p.category || "").trim()).filter(Boolean)
      ),
    ].sort();
    return unique.length ? unique : [
      "CNC Machining",
      "Motors & Drives",
      "Hydraulic Systems",
      "Process Automation",
      "Generators & Power",
      "Industrial Pumps",
      "Material Handling"
    ];
  }, [products]);

  const brands = [
    "SIEMENS",
    "ABB",
    "SCHNEIDER ELECTRIC",
    "L&T HEAVY ENG",
    "KIRLOSKAR",
    "DANFOSS",
    "CROMPTON",
    "HAVELLS INDUSTRIAL",
    "HONEYWELL",
  ];

  const benefits = [
    {
      icon: Truck,
      title: "Pan-India Freight Logistics",
      desc: "Heavy machinery specialized transport with live GPS & transit telemetry.",
    },
    {
      icon: BadgeCheck,
      title: "Direct OEM Test Reports",
      desc: "Zero counterfeit risk with factory test certificates and ISO compliance.",
    },
    {
      icon: ShieldCheck,
      title: "Escrow Milestone Protection",
      desc: "Funds released strictly upon physical gate inspection and QA clearance.",
    },
    {
      icon: Calculator,
      title: "Direct OEM Volume Pricing",
      desc: "Institutional pricing tiers with transparent BOM discounts without markups.",
    },
    {
      icon: Cpu,
      title: "AI Spec Matching Matrix",
      desc: "Instant discovery of compatible equipment models and OEM drop-in replacements.",
    },
  ];

  const displayProducts = useMemo(() => {
    if (activeTab === "Trending") return products.slice(0, 8);
    const tab = activeTab.toLowerCase();
    const filtered = products.filter((p) => {
      const cat = (p.category || "").toLowerCase();
      if (tab.includes("motors") && (cat.includes("motor") || cat.includes("drive"))) return true;
      if (tab.includes("cnc") && cat.includes("cnc")) return true;
      if (tab.includes("pump") && cat.includes("pump")) return true;
      if (tab.includes("automation") && (cat.includes("process") || cat.includes("automation")))
        return true;
      return cat.includes(tab);
    });
    return filtered.length ? filtered.slice(0, 8) : products.slice(0, 8);
  }, [products, activeTab]);

  return (
    <div className="im-home bg-north-bg text-slate-800 antialiased overflow-x-hidden">
      {/* Toast Notice */}
      {notice && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-slate-700 animate-slide-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* HERO SECTION */}
      <section className="relative bg-north-charcoal text-white pt-12 pb-20 lg:pt-16 lg:pb-28 overflow-hidden border-b border-slate-800">
        {/* Subtle background glow & mesh pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#ff4d26_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-north-orange-deep/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -left-32 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-7 flex flex-col items-start">
              {/* Trust Tag */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-xs font-medium text-slate-300 mb-6 backdrop-blur-xs">
                <span className="w-2 h-2 rounded-full bg-north-orange-deep animate-pulse" />
                <span className="text-white font-semibold">Factory-Direct Industrial Grid</span>
                <span className="text-slate-600">|</span>
                <span className="text-amber-400">ISO 9001:2015 Tier-1</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white mb-6">
                Heavy Machinery &amp; Industrial Equipment,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-north-orange-deep to-amber-400">
                  Sourced at Source.
                </span>
              </h1>

              {/* Value Proposition Description */}
              <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl mb-8">
                Empowering India’s manufacturing plants, EPC contractors, and MSMEs with verified OEM pricing, comprehensive engineering spec matrices, and escrow-backed milestone procurement.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-10 w-full sm:w-auto">
                <Link
                  to="/products"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white font-bold text-sm shadow-glow-orange hover:shadow-lg transition-all flex items-center justify-center gap-2 text-decoration-none group"
                >
                  <span>Explore Machinery Catalog</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/compare"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white font-semibold text-sm border border-slate-700 transition-all flex items-center justify-center gap-2 text-decoration-none"
                >
                  <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                  <span>Launch SpecMatrix Compare</span>
                </Link>
              </div>

              {/* Proof Metric Tags */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-400 border-t border-slate-800/80 pt-6 w-full">
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>30k+ Audited OEM Listings</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Real-Time Benchmarking</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-north-orange-deep shrink-0" />
                  <span>Escrow Milestone Security</span>
                </span>
              </div>
            </div>

            {/* Right Visual Hero Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none rounded-3xl overflow-hidden border border-slate-700/70 shadow-2xl bg-gradient-to-b from-slate-800 to-slate-900 group">
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <img
                    loading="eager" fetchpriority="high" src={industrialPlantHero}
                    alt="Precision Industrial Assembly Floor"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-north-charcoal via-transparent to-transparent" />
                </div>

                {/* Spotlight Floating Feature Pill */}
                <div className="p-5 bg-north-charcoal-2 border-t border-slate-800">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Spotlight OEM Deal
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Direct Rebate
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white mb-1">
                    Siemens IE3 Three-Phase Severe Duty Motor
                  </div>
                  <p className="text-xs text-slate-400 mb-3">
                    High-efficiency 75kW 1500 RPM motor with factory IP55 enclosure and calibrated vibration sensors.
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="text-base font-black text-white">₹1,45,000</div>
                    <Link
                      to="/products?q=Siemens"
                      className="text-xs text-north-orange-deep hover:underline font-semibold flex items-center gap-1"
                    >
                      View OEM Offer <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TELEMETRY METRIC RIBBON */}
      <section className="bg-white border-b border-slate-200/90 py-6">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col">
              <span className="text-xs font-medium text-slate-500 mb-1">Total Procurement GTV</span>
              <strong className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">₹48.2 Cr+</strong>
              <small className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" /> +28.4% YoY enterprise volume
              </small>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col">
              <span className="text-xs font-medium text-slate-500 mb-1">Verified OEM Partners</span>
              <strong className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">340+ Active</strong>
              <small className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-1">
                <BadgeCheck className="w-3 h-3 text-sky-500" /> Tier-1 audited manufacturing plants
              </small>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col">
              <span className="text-xs font-medium text-slate-500 mb-1">Calibrated Spec SKUs</span>
              <strong className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">12,400+ Units</strong>
              <small className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-1">
                <FileCheck className="w-3 h-3 text-emerald-500" /> 100% factory datasheet verified
              </small>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60 flex flex-col">
              <span className="text-xs font-medium text-slate-500 mb-1">Gateway Availability</span>
              <strong className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">99.98%</strong>
              <small className="text-[11px] text-emerald-600 font-medium flex items-center gap-1 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> High-frequency nodes active
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY EXPLORATION RAIL / GRID */}
      <section className="py-12 sm:py-16 container mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
              INDUSTRIAL TAXONOMY
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Browse Machinery by Category
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
              Engineered components, CNC systems, and heavy capital tools categorized for rapid procurement.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollRail(categoryRailRef, "left")}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors shadow-2xs"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(categoryRailRef, "right")}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors shadow-2xs"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <Link
              to="/products"
              className="ml-2 text-xs font-bold text-north-orange-deep hover:underline flex items-center gap-1 text-decoration-none"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Scrollable Categories Rail */}
        <div
          ref={categoryRailRef}
          className="flex gap-4 overflow-x-auto pb-4 scrollbar-none snap-x"
        >
          {categories.map((catName) => (
            <Link
              key={catName}
              to={`/products?category=${encodeURIComponent(catName)}`}
              className="snap-start shrink-0 w-44 sm:w-52 p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-north-orange-deep shadow-xs hover:shadow-lg transition-all duration-200 text-decoration-none flex flex-col items-start group"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-50 group-hover:bg-north-orange-deep/10 text-slate-700 group-hover:text-north-orange-deep flex items-center justify-center transition-colors mb-3 border border-slate-100">
                <Layers className="w-6 h-6" />
              </div>
              <span className="text-sm font-bold text-slate-900 group-hover:text-north-orange-deep transition-colors leading-snug line-clamp-2">
                {catName}
              </span>
              <span className="text-[11px] text-slate-400 font-medium mt-1">
                Verified OEM Catalog
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED MACHINERY & SPEC BENCHMARKING */}
      <section className="py-12 sm:py-16 bg-slate-100/70 border-y border-slate-200/80">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
                LIVE MARKETPLACE TELEMETRY
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Featured Industrial Machinery
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
                Real-time active RFQ shortlists, verified manufacturer models, and immediate shipping availability.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-slate-200/80 rounded-xl shadow-2xs">
              {["Trending", "Motors & Drives", "CNC Machining", "Hydraulic Systems"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === tab
                      ? "bg-north-orange-deep text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-bold shadow-xs hover:shadow-md transition-all text-decoration-none"
            >
              <span>Explore Complete 12,000+ Industrial Inventory</span>
              <ArrowRight className="w-4 h-4 text-north-orange-deep" />
            </Link>
          </div>
        </div>
      </section>

      {/* ENTERPRISE VALUE PROPOSITIONS */}
      <section className="py-14 sm:py-20 container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            ENTERPRISE ASSURANCE
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Built for Industrial Procurement Officers
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-2">
            Eliminating supply chain friction, counterfeit machinery, and opaque middleman markups across Indian industry.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {benefits.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-lg transition-all flex flex-col items-start"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-50 text-north-orange-deep border border-slate-100 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">{b.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* OEM PARTNERS BRAND STRIP */}
      <section className="oem-band" aria-labelledby="oem-title">
        <div className="container">
          <p id="oem-title">Directly Partnered with Certified Global Industrial OEMs</p>
          <ul>{brands.map(brand => <li key={brand}>{brand}</li>)}</ul>
        </div>
      </section>

      {/* FAQ ACCORDION SECTION */}
      <section className="py-14 sm:py-20 container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
            HELP &amp; GOVERNANCE
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Everything you need to know about purchasing or listing on Industry Mandi.
          </p>
        </div>

        <div className="space-y-3">
          {[
            [
              "How does SpecMatrix comparison work?",
              "Click the Compare button on any product card or catalog listing to add equipment to your shortlist. Open the SpecMatrix Compare drawer to audit critical engineering parameters (kW power, RPM, frame size, torque, IP rating) side by side.",
            ],
            [
              "How are sellers and OEMs verified?",
              "Every vendor must submit business registration, GSTIN verification, factory ISO certifications, and direct manufacturer authorization letters before their products are published to the grid.",
            ],
            [
              "How does Escrow Milestone Payment protect buyers?",
              "When you submit a procurement order, funds are deposited into an escrow account. The vendor ships the equipment, and payments are only released once your QA inspector or receiving dock validates the unit.",
            ],
            [
              "Can I register as an OEM or equipment supplier?",
              "Yes! Simply choose 'Join as Vendor' or click 'Get Started' to submit your manufacturing catalog. Our vendor onboard team reviews submissions within 24 business hours.",
            ],
          ].map(([q, a], idx) => (
            <details
              key={idx}
              className="group p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs open:border-slate-300 open:shadow-md transition-all cursor-pointer"
            >
              <summary className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-900 list-none select-none">
                <span>{q}</span>
                <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform shrink-0 ml-3" />
              </summary>
              <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <MarketFooter />
    </div>
  );
}

export function FrequentlyAskedQuestions() {
  const questions = [
    [
      "How does SpecMatrix comparison work?",
      "Click the Compare button on any product card or catalog listing to add equipment to your shortlist. Open the SpecMatrix Compare drawer to audit critical engineering parameters (kW power, RPM, frame size, torque, IP rating) side by side.",
    ],
    [
      "How are sellers and OEMs verified?",
      "Every vendor must submit business registration, GSTIN verification, factory ISO certifications, and direct manufacturer authorization letters before their products are published to the grid.",
    ],
    [
      "How does Escrow Milestone Payment protect buyers?",
      "When you submit a procurement order, funds are deposited into an escrow account. The vendor ships the equipment, and payments are only released once your QA inspector or receiving dock validates the unit.",
    ],
    [
      "Can I register as an OEM or equipment supplier?",
      "Yes! Simply choose 'Join as Vendor' or click 'Get Started' to submit your manufacturing catalog. Our vendor onboard team reviews submissions within 24 business hours.",
    ],
  ];

  return (
    <section className="py-14 sm:py-20 container mx-auto px-4 max-w-4xl">
      <div className="text-center mb-10">
        <span className="text-xs font-bold uppercase tracking-wider text-north-orange-deep">
          HELP &amp; GOVERNANCE
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
          Frequently Asked Questions
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Everything you need to know about purchasing or listing on Industry Mandi.
        </p>
      </div>

      <div className="space-y-3">
        {questions.map(([q, a], idx) => (
          <details
            key={idx}
            className="group p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs open:border-slate-300 open:shadow-md transition-all cursor-pointer"
          >
            <summary className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-900 list-none select-none">
              <span>{q}</span>
              <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform shrink-0 ml-3" />
            </summary>
            <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default Home;
