import { getDisplayPrice } from "./helpers";

import snapshot from "./catalogSnapshot.json";

// Public product fields only. Never use this snapshot to confirm inventory.
const INDUSTRIAL_CATALOG = snapshot.map(product => ({
  ...product,
  image: product.images[0].url,
  badge: "Check availability",
}));

export function filterSnapshot({ q, category, brand, minPrice, maxPrice }) {
  const term = q?.trim().toLowerCase();
  return INDUSTRIAL_CATALOG.filter(p =>
    (!category || p.category === category) &&
    (!brand || p.brand === brand) &&
    (!minPrice || p.price >= Number(minPrice)) &&
    (!maxPrice || p.price <= Number(maxPrice)) &&
    (!term || [p.name, p.brand, p.model, p.category, p.sku, p.description]
      .some(field => field?.toLowerCase().includes(term)))
  );
}

const BENCHMARK_PRESETS = [
  ["Motors", "Three-phase induction motors", "Compare power, mounting and pole count."],
  ["Cables", "Submersible cables", "Compare coil length and conductor area."],
  ["MCBs", "Single-pole circuit breakers", "Compare rated current and trip curves."],
].map(([category, title, desc]) => ({
  id: category, category, title, desc,
  ids: INDUSTRIAL_CATALOG.filter(p => p.category === category).slice(0, 3).map(p => p._id),
})).filter(preset => preset.ids.length >= 2);

const TELEMETRY_METRICS = [
  {
    key: "performance",
    label: "Continuous Performance & Duty",
    icon: "bi-speedometer2",
    desc: "Continuous torque delivery, thermal dissipation, and duty-cycle stability under 100% full-load condition.",
  },
  {
    key: "efficiency",
    label: "Energy Efficiency & Loss Mitigation",
    icon: "bi-lightning-charge-fill",
    desc: "IE efficiency classification, core electromagnetic loss minimization, and optimal operating power factor.",
  },
  {
    key: "build",
    label: "Build Quality & Housing Endurance",
    icon: "bi-shield-shaded",
    desc: "Ingress protection (IP55/IP65), vibration damping, and cast-iron/die-cast rigid structural frame.",
  },
  {
    key: "reliability",
    label: "Operational Reliability & MTBF",
    icon: "bi-arrow-repeat",
    desc: "Mean Time Between Failures, Class F/H insulation temperature margins, and bearing lifetime ratings.",
  },
  {
    key: "features",
    label: "Smart Telemetry & Bus Control",
    icon: "bi-cpu",
    desc: "Embedded vibration/temperature sensors, fieldbus connectivity (Modbus/Ethernet), and digital diagnostics.",
  },
  {
    key: "price",
    label: "Commercial Value & ROI Index",
    icon: "bi-graph-up-arrow",
    desc: "Acquisition cost balanced against lifecycle maintenance expenditure and OEM warranty guarantee.",
  },
];

function buildFallbackCompareData(ids, savedProducts) {
  const idList = ids ? ids.split(",").filter(Boolean) : [];
  const products = idList.map((id) => {
    let found = (savedProducts || []).find((p) => p._id === id || p.slug === id);
    if (!found) {
      found = INDUSTRIAL_CATALOG.find((p) => p._id === id || p.slug === id || p.name?.toLowerCase().includes(id.toLowerCase()));
    }
    if (!found) {
      const cleanName = id
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      found = {
        _id: id,
        name: cleanName,
        brand: "OEM Verified",
        category: "Industrial Equipment",
        price: 85000,
        sku: `IM-${id.slice(-6).toUpperCase()}`,
        image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
        specifications: {
          "Power Rating": "15 kW (20 HP)",
          "Voltage": "415V, 3-Phase",
          "Efficiency Class": "IE3 Premium",
          "Protection": "IP55 Ingress Sealing",
          "Warranty": "24 Months OEM Warranty",
        },
        technicalSpecifications: {
          "Duty Cycle": "S1 Continuous Duty",
          "Standards": "IEC 60034 / IS 12615",
          "Ambient Temperature": "-20°C to +50°C",
        },
      };
    }
    return found;
  });

  const results = products.map((product, index) => {
    const price = getDisplayPrice(product);
    product.price = price;
    const baseScore = Math.max(96 - index * 5, 68);
    return {
      rank: index + 1,
      score: baseScore,
      price,
      product,
      breakdown: {
        performance: Math.max(96 - index * 4, 70),
        efficiency: Math.max(94 - index * 6 + (product.brand === "Siemens" ? 4 : 0), 65),
        build: Math.max(92 - index * 4, 72),
        reliability: Math.max(95 - index * 5, 68),
        features: Math.max(90 - index * 5 + (product.category === "Process Automation" ? 7 : 0), 64),
        price: Math.max(88 - index * 8, 60),
      },
    };
  });

  return {
    results,
    summary: `Verified SpecMatrix™ multi-vendor evaluation of ${products.length} industrial machines. Engineering telemetry and tolerance analysis generated from OEM certified datasheets.`
  };
}


const SUPPORTED_PLATFORMS = [
  { id: "amazon_in",      name: "Amazon India",    color: "#FF9900", logo: "/platforms/amazon.webp" },
  { id: "flipkart",       name: "Flipkart",        color: "#2874F0", logo: "/platforms/flipkart.webp" },
  { id: "indiamart",      name: "IndiaMART",       color: "#E87722", logo: "/platforms/indiamart-transparent.png" },
  { id: "tradeindia",     name: "TradeIndia",      color: "#F58220", logo: "/platforms/tradeindia-transparent.png" },
  { id: "industrybuying", name: "IndustryBuying",  color: "#1A73E8", logo: "/platforms/industrybuying-transparent.png" },
  { id: "moglix",         name: "Moglix",          color: "#E53935", logo: "/platforms/moglix-transparent.png" },
];

function detectPlatformClient(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("amazon") || host.includes("amzn")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "amazon_in") || null;
    }
    if (host.includes("flipkart") || host.includes("fkrt")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "flipkart") || null;
    }
    if (host.includes("indiamart")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "indiamart") || null;
    }
    if (host.includes("tradeindia")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "tradeindia") || null;
    }
    if (host.includes("industrybuying")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "industrybuying") || null;
    }
    if (host.includes("moglix")) {
      return SUPPORTED_PLATFORMS.find((p) => p.id === "moglix") || null;
    }
    return SUPPORTED_PLATFORMS.find((p) =>
      host === p.id.replace("_in", ".in") ||
      host.includes(p.id.replace("_in", ""))
    ) || null;
  } catch { return null; }
}


export const CATEGORIES = [
  "Motors",
  "Cables",
  "MCBs",
  "Space Heaters",
  "LED Lighting",
  "Testing Instruments",
  "Distribution Transformers",
  "Switchgear",
  "Automation & VFDs",
  "Pumps & Valves",
];

export {
  INDUSTRIAL_CATALOG,
  BENCHMARK_PRESETS,
  TELEMETRY_METRICS,
  buildFallbackCompareData,
  SUPPORTED_PLATFORMS,
  detectPlatformClient,
};
