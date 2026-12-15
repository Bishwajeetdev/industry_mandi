const cache = new Map();
const pending = new Map();
const words = s => String(s || "").toLowerCase().match(/[a-z0-9]+/g) || [];
const compact = s => words(s).join("");
const quantities = s => [...s.toLowerCase().matchAll(/\b(\d+(?:\.\d+)?)\s*(kw|w|v|mm|ah|hp|ml|l|kg|pcs|pack|bar|rpm|a)\b/g)]
  .map(([,n,u]) => Number(n) + u);

export function matchesProduct(product, title) {
  const name = product.name || "";
  if (typeof title !== "string") return false;
  const target = compact(title);
  // Bosch pages use an ordering code as model. Retailers often list the tool series instead.
  const series = name.match(/^(?:PRO\s+)?([A-Z]{2,5})\s*(\d{2,4})$/i);
  if (series && compact(product.brand) === "boschprofessional") {
    const code = title.match(/\b060[0-9a-z]{7}\b/i)?.[0];
    if (code && compact(code) !== compact(product.model)) return false;
    if (new RegExp("\\b" + series[1] + "[ -]*" + series[2] + "\\b", "i").test(title)) {
      product = { ...product, brand: "Bosch", model: series[1] + " " + series[2] };
    }
  }
  if (!target || (product.brand && !target.includes(compact(product.brand)))) return false;
  if (product.model) {
    const model = words(product.model).join("[\\s._/-]*");
    if (!model || !new RegExp("\\b" + model + "\\b", "i").test(title)) return false;
  }
  const source = [name, product.model, product.capacity, product.variant].filter(Boolean).join(" ");
  const specs = quantities(source);
  if (product.variant && !target.includes(compact(product.variant))) return false;
  const other = quantities(title);
  if (specs.some(x => !other.includes(x))) return false;
  if (other.some(x => specs.some(y => y.replace(/[\d.]/g,"") === x.replace(/[\d.]/g,"") && x !== y))) return false;
  const pack = s => s.match(/\bpack\s+of\s+(\d+)/i)?.[1] || "1";
  if (pack(source) !== pack(title)) return false;
  if (other.some(x => /(?:pcs|pack)$/.test(x) && !specs.includes(x))) return false;
  if (/\b(for|compatible with|replacement|accessory|case only)\b/i.test(title) && !/\b(for|replacement)\b/i.test(name)) return false;
  if (product.brand && product.model && compact(product.model).length >= 3) return true;
  const identifiers = s => words(s).filter(t => /\d/.test(t) && !/^\d+(?:w|kw|v|mm|ah|hp|ml|l|kg|pcs|pack|bar|rpm|a)$/.test(t));
  if (identifiers(title).some(t => !identifiers(source).includes(t))) return false;
  const terms = [...new Set(words(name).filter(t => t.length > 1 && !/^(buy|online|india|price|com|www|html)$/.test(t)))];
  return terms.length >= 2 && terms.every(t => target.includes(t)) &&
    words(name).filter(t => /\d/.test(t)).every(t => words(title).includes(t) || /[a-z]/.test(t));
}

export function shoppingOffers(product, rows) {
  const offers = [];
  for (const row of rows) {
    const url = row?.link || row?.product_link;
    const price = row?.extracted_price;
    if (!/^https?:\/\/[^/]+/i.test(url) || typeof row.source !== "string" || !row.source || !Number.isFinite(price) || price <= 0 ||
        !/^(₹|INR|Rs\.?)/i.test(row.price || "") || !matchesProduct(product, row.title)) continue;
    const delivery = row.delivery || "";
    const shipping = /free (shipping|delivery)/i.test(delivery) ? 0 :
      Number(delivery.match(/₹([\d,.]+)/)?.[1]?.replaceAll(",", "") || NaN);
    offers.push({
      source: "external", platform: row.source, seller: row.title, url, price,
      availability: row.out_of_stock || row.in_stock === false ? "out_of_stock" : "check_live",
      shipping: Number.isFinite(shipping) ? shipping : null,
      last_updated: new Date(), fetch_required: false
    });
  }
  return offers;
}

async function lookup(q, key) {
  const params = new URLSearchParams({engine:"google_shopping", google_domain:"google.co.in", gl:"in", hl:"en", q, api_key:key});
  const response = await fetch("https://serpapi.com/search.json?" + params, {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error("Shopping request failed");
  const body = await response.json();
  if (body.error) throw new Error("Shopping provider error");
  const rows = (body.shopping_results || []).slice(0, 40).map(
    ({title, source, link, product_link, extracted_price, price, delivery, out_of_stock, in_stock}) =>
      ({title, source, link, product_link, extracted_price, price, delivery, out_of_stock, in_stock})
  );
  if (cache.size >= 150) cache.delete(cache.keys().next().value);
  cache.set(q, { rows, expires: Date.now() + 900000 });
  return rows;
}

export async function searchMarketplaces(product) {
  const key = process.env.SERPAPI_API_KEY?.trim();
  if (!key) return { offers: [], warning: "Marketplace search is not configured. Only the submitted link and Industry Mandi catalog were checked." };
  const missing = [product.brand, product.model].filter(value => value && !compact(product.name).includes(compact(value)));
  const q = [...missing, product.name].join(" ").slice(0, 180).trim();
  if (!q) return {offers: [], warning: "No product name or model was found for marketplace search."};
  try {
    const hit = cache.get(q);
    let rows = hit?.rows;
    if (!hit || hit.expires <= Date.now()) {
      if (!pending.has(q)) pending.set(q, lookup(q, key).finally(() => pending.delete(q)));
      rows = await pending.get(q);
    }
    const offers = shoppingOffers(product, rows);
    return { offers, warning: offers.length ? null : "No matching INR listings found on Google Shopping." };
  } catch {
    return { offers: [], warning: "Google Shopping search is temporarily unavailable. Showing other results." };
  }
}

export function rankOffers(offers) {
  const seen = new Set();
  return offers.map(offer => ({
    ...offer,
    total: offer.price > 0 && offer.availability !== "out_of_stock"
      ? Math.round((offer.price + (offer.shipping ?? 0)) * 100) / 100 : null
  })).sort((a,b) => (a.total ?? Infinity) - (b.total ?? Infinity)).filter(offer => {
    if (offer.source === "internal") return true;
    const key = offer.platform + "|" + offer.url;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
