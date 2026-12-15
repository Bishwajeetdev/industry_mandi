import { searchMarketplaces, rankOffers, matchesProduct } from "../services/marketplaceSearchService.js";
import Product from "../models/Product.js";
import ProductRequest from "../models/ProductRequest.js";
import VendorOffer from "../models/VendorOffer.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import { extractProductFromUrl, normalizeExtractedProduct, parseProductUrl, extractCatalogIdentifier } from "../services/productExtractionService.js";

const published = { status: { $in: ["published", "approved"] } };
const esc = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const tokens = (value) => String(value || "").toLowerCase().match(/[a-z0-9]+(?:[.-][a-z0-9]+)*/g) || [];
const mapObject = (value) => Object.fromEntries(value instanceof Map ? value : Object.entries(value || {}));
const normalizedText = (value) => norm(value).replace(/^the/, "");

function toPublic(product, confidence) {
  return {
    _id: product._id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    model: product.model,
    sku: product.sku,
    gtin: product.gtin,
    category: product.category,
    variant: product.variant,
    color: product.color,
    capacity: product.capacity,
    price: product.price,
    specifications: mapObject(product.specifications),
    technicalSpecifications: mapObject(product.technicalSpecifications),
    images: product.images || [],
    ...(confidence === undefined ? {} : { confidence })
  };
}

function keywordTerms(source) {
  const ignored = new Set([
    "the", "and", "for", "with", "from", "this", "that", "product", "products", "item", "items",
    "online", "buy", "price", "india", "shop", "http", "https", "www", "com", "category",
    "categories", "details", "detail", "view", "brand", "html", "htm", "php", "dp", "gp", "proddetail",
    "undefined", "null"
  ]);
  const rawText = [
    source.name, source.brand, source.model, source.sku, source.gtin,
    source.category, source.variant, source.color, source.capacity,
    ...(source.keywords || []),
    ...Object.values(source.specifications || {})
  ].join(" ");
  return [...new Set(tokens(rawText))]
    .filter((term) => term.length >= 2 && !ignored.has(term))
    .slice(0, 15);
}

function scoreSimilar(source, candidate, terms) {
  const candidateSpecs = { ...mapObject(candidate.specifications), ...mapObject(candidate.technicalSpecifications) };
  const candidateText = [
    candidate.name, candidate.brand, candidate.model, candidate.sku,
    candidate.category, candidate.variant, candidate.color, candidate.capacity,
    candidate.slug, ...Object.values(candidateSpecs)
  ].join(" ").toLowerCase();

  const searchTerms = terms || keywordTerms(source);
  const matchedTerms = searchTerms.filter((term) => candidateText.includes(term.toLowerCase()));

  if (!matchedTerms.length) return 0;

  let score = 20 + matchedTerms.length * 10;
  if (candidate.brand && searchTerms.some((t) => norm(t) === norm(candidate.brand))) {
    score += 25;
  }
  if (candidate.model && searchTerms.some((t) => norm(t) === norm(candidate.model))) {
    score += 25;
  }
  if (candidate.sku && searchTerms.some((t) => norm(t) === norm(candidate.sku))) {
    score += 30;
  }
  if (source.category && candidate.category) {
    const sCat = norm(source.category);
    const cCat = norm(candidate.category);
    if (sCat === cCat || sCat.includes(cCat) || cCat.includes(sCat)) score += 15;
  }

  const nameTokens = tokens(candidate.name);
  const nameMatchedCount = searchTerms.filter((t) => nameTokens.includes(t)).length;
  score += nameMatchedCount * 8;

  return Math.min(99, Math.round(score));
}

async function findProductByIdentifier(identifier) {
  if (!identifier) return null;
  const isObjectId = mongoose.Types.ObjectId.isValid(identifier);
  const conditions = [
    ...(isObjectId ? [{ _id: identifier }] : []),
    { slug: identifier },
    { slug: new RegExp(`^${esc(identifier)}$`, "i") },
    { sku: identifier.toUpperCase() },
    { model: new RegExp(`^${esc(identifier)}$`, "i") },
  ];
  let p = await Product.findOne({ ...published, $or: conditions }).lean();
  if (p) return p;

  const slugClean = identifier.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (slugClean && slugClean !== identifier) {
    p = await Product.findOne({ ...published, slug: slugClean }).lean();
    if (p) return p;
  }
  return null;
}

async function exactMatch(extracted) {
  const checks = [];
  if (extracted.gtin) checks.push({ gtin: new RegExp(`^${esc(extracted.gtin)}$`, "i") });
  if (extracted.sku) checks.push({ sku: new RegExp(`^${esc(extracted.sku)}$`, "i") });
  if (extracted.model && !extracted.brand) checks.push({ model: new RegExp(`^${esc(extracted.model)}$`, "i") });
  if (checks.length) {
    const direct = await Product.findOne({ ...published, $or: checks }).lean();
    if (direct) return direct;
  }
  if (extracted.brand && extracted.model) {
    const brandModel = await Product.findOne({
      ...published,
      brand: new RegExp(`^${esc(extracted.brand)}$`, "i"),
      model: new RegExp(`^${esc(extracted.model)}$`, "i"),
      ...(extracted.variant ? { variant: new RegExp(`^${esc(extracted.variant)}$`, "i") } : {})
    }).lean();
    if (brandModel) return brandModel;
  }
  if (extracted.name) {
    const exactName = await Product.findOne({
      ...published,
      name: new RegExp(`^${esc(extracted.name)}$`, "i")
    }).lean();
    if (exactName) return exactName;

    const nameKey = normalizedText(extracted.name);
    if (nameKey.length >= 6) {
      const candidates = await Product.find(published).limit(200).lean();
      const nameMatch = candidates.find((candidate) => {
        const candidateKey = normalizedText(candidate.name);
        return candidateKey === nameKey;
      });
      if (nameMatch) return nameMatch;
    }
  }
  return null;
}

async function findSimilar(extracted, excludeId) {
  const terms = keywordTerms(extracted);
  if (!terms.length) return [];

  const termRegexes = terms.slice(0, 10).map((t) => new RegExp(esc(t), "i"));
  const orClauses = termRegexes.flatMap((re) => [
    { name: re },
    { brand: re },
    { model: re },
    { sku: re },
    { category: re },
    { slug: re },
    { variant: re },
    { description: re },
  ]);

  let candidates = [];
  try {
    candidates = await Product.find({
      ...published,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
      $or: orClauses,
    }).limit(60).lean();
  } catch (error) {
    console.error("[price-finder] candidate search failed", error.message);
  }

  if (candidates.length < 5) {
    try {
      const textMatches = await Product.find(
        { ...published, ...(excludeId ? { _id: { $ne: excludeId } } : {}), $text: { $search: terms.slice(0, 5).join(" ") } },
        { score: { $meta: "textScore" } }
      ).limit(20).lean();
      const existingIds = new Set(candidates.map((c) => String(c._id)));
      for (const tm of textMatches) {
        if (!existingIds.has(String(tm._id))) {
          candidates.push(tm);
          existingIds.add(String(tm._id));
        }
      }
    } catch {
      // Text search is optional
    }
  }

  return candidates
    .filter((product) => !excludeId || String(product._id) !== String(excludeId))
    .map((product) => ({ product, confidence: scoreSimilar(extracted, product, terms) }))
    .filter(({ confidence }) => confidence > 0)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 8)
    .map(({ product, confidence }) => toPublic(product, confidence));
}

async function buildOffers(product, rawUrl, extracted, internal) {
  const offers = [];
  if (product && product._id) {
    const vendorOffers = await VendorOffer.find({ product: product._id, status: "approved" })
      .populate("vendor", "name profile.company")
      .lean();
    for (const vo of vendorOffers) {
      if (!(vo.price > 0)) continue;
      offers.push({
        platform: "Industry Mandi",
        platform_color: "#3b82f6",
        seller: vo.vendor?.profile?.company || vo.vendor?.name || "Verified Vendor",
        price: vo.price,
        availability: vo.stock === "available" ? "in_stock" : vo.stock || "check_live",
        shipping: vo.shippingCost || 0,
        last_updated: vo.updatedAt || new Date(),
        url: `/product/${product.slug || product._id}`,
        source: "internal",
        fetch_required: false,
      });
    }
    if (product.price > 0 && !offers.some(o => o.price === product.price && o.availability !== "out_of_stock")) {
      offers.push({
        platform: "Industry Mandi Direct",
        platform_color: "#3b82f6",
        seller: "Catalog listing",
        price: product.price,
        availability: product.stock === 0 ? "out_of_stock" : product.stock > 0 ? "in_stock" : "check_live",
        shipping: null,
        last_updated: product.updatedAt || new Date(),
        url: `/product/${product.slug || product._id}`,
        source: "internal",
        fetch_required: false,
      });
    }
  }

  if (!internal) {
    offers.push({
      platform: new URL(rawUrl).hostname.replace(/^www\./, ""),
      seller: "Submitted listing",
      price: extracted.price || null,
      availability: extracted.availability || "check_live",
      shipping: null,
      url: rawUrl,
      source: "external",
      fetch_required: !extracted.price
    });
  }
  return offers;
}

function validUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

export async function findByUrl(req, res) {
  const rawUrl = typeof req.body.url === "string" ? req.body.url.trim() : "";
  if (!rawUrl) {
    return res.status(400).json({ success: false, message: "A product URL is required." });
  }

  let parsed;
  try {
    parsed = parseProductUrl(rawUrl);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
  const clientOrigins = (process.env.CLIENT_URL || "").split(",").map(value => value.trim().replace(/\/$/, ""));
  const internal = parsed.isLocal || clientOrigins.includes(parsed.url.origin) || /^(?:industry-?mandi\.(?:com|in)|industry-mandi01\.onrender\.com)$/.test(parsed.domain);
  let matched = null;
  let extracted;
  let extractionSource;
  let extractionWarning = null;
  let catalogWarning = null;
  if (internal) {
    try {
      matched = await findProductByIdentifier(extractCatalogIdentifier(rawUrl));
    } catch {
      catalogWarning = "Industry Mandi catalog lookup failed.";
    }
  }
  if (matched) {
    extracted = normalizeExtractedProduct(toPublic(matched), rawUrl);
    extractionSource = "catalog_direct";
  } else {
    try {
      const result = await extractProductFromUrl(rawUrl);
      extracted = result.product;
      extractionSource = result.source;
    } catch {
      extracted = normalizeExtractedProduct({}, rawUrl);
      extractionSource = "url_fallback";
      extractionWarning = "Could not read the page. Search used words from the link. Check the model before buying.";
    }
  }

  const shopping = parsed.isLocal && !matched
    ? { offers: [], warning: "Could not identify this local catalog link." }
    : searchMarketplaces(extracted);
  let similar = [];
  let offers;
  try {
    if (!matched) matched = await exactMatch(extracted);
    if (matched && extractionSource !== "catalog_direct" &&
        !(extracted.gtin && extracted.gtin === matched.gtin) &&
        !matchesProduct(extracted, [matched.brand, matched.name, matched.model, matched.capacity, matched.variant].filter(Boolean).join(" "))) {
      matched = null;
    }
    similar = await findSimilar(extracted, matched?._id);
    if (!matched) {
      const equivalent = similar.find(item => matchesProduct(extracted, [item.brand, item.name, item.model, item.capacity, item.variant].filter(Boolean).join(" ")));
      if (equivalent) {
        matched = await Product.findOne({ ...published, _id: equivalent._id }).lean();
        if (matched) similar = similar.filter(item => item !== equivalent);
      }
    }
  } catch {
    catalogWarning = "Some Industry Mandi matches could not be loaded.";
  }
  try {
    offers = await buildOffers(matched, rawUrl, extracted, internal);
  } catch {
    catalogWarning = "Industry Mandi vendor prices could not be loaded.";
    offers = await buildOffers(null, rawUrl, extracted, internal);
  }
  const marketplace = await shopping;
  return res.json({ success: true, data: {
    extractionStatus: "succeeded", submittedUrl: rawUrl, extracted, extractionSource,
    extractionWarning, catalogWarning, marketplaceWarning: marketplace.warning,
    matchType: matched ? "exact" : similar.length ? "similar" : "none",
    matched: matched ? toPublic(matched) : null, similar,
    offers: rankOffers([...offers, ...marketplace.offers])
  }});
}

export async function requestProduct(req, res) {
  const rawUrl = typeof req.body.url === "string" ? req.body.url.trim() : "";
  if (!validUrl(rawUrl)) return res.status(400).json({ success: false, message: "Please provide a valid http/https product URL." });
  const extracted = normalizeExtractedProduct(req.body.extracted || {}, rawUrl);
  const request = await ProductRequest.create({
    user: req.user?._id || null,
    productUrl: rawUrl,
    productName: extracted.name,
    extractedKeywords: extracted.keywords,
    brand: extracted.brand,
    category: extracted.category,
    productDetails: extracted,
    imageUrl: extracted.imageUrl,
    status: "pending"
  });
  res.status(201).json({
    success: true,
    data: { _id: request._id, status: request.status, requestedAt: request.requestedAt },
    message: "Product request submitted. We will review it shortly."
  });
}
