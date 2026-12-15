import test from "node:test";
import assert from "node:assert/strict";
import Product from "../models/Product.js";
import VendorOffer from "../models/VendorOffer.js";
import { findByUrl } from "../controllers/priceFinderController.js";
import { matchesProduct, searchMarketplaces, shoppingOffers } from "../services/marketplaceSearchService.js";
import { extractProductFromHtml } from "../services/productExtractionService.js";

const drill = {name: "Bosch GSB 600 Drill", brand: "Bosch", model: "GSB 600"};
const listing = {title:"Bosch GSB 600 Drill", price:"₹2,900", extracted_price:2900, source:"Shop", product_link:"https://www.google.co.in/search?q=drill", delivery:"Free delivery"};
const run = url => findByUrl({body:{url}}, {json: result => result.data});

test("compare pasted listing, shopping results and catalog by known costs", async t => {
  const key = process.env.SERPAPI_API_KEY;
  t.after(() => {
    if (key === undefined) delete process.env.SERPAPI_API_KEY;
    else process.env.SERPAPI_API_KEY = key;
  });
  process.env.SERPAPI_API_KEY = "test";
  const product = {...drill, _id:"1", stock:1, price:3200, slug:"bosch"};
  t.mock.method(Product, "findOne", () => ({lean: async () => product}));
  t.mock.method(Product, "find", () => ({limit: () => ({lean: async () => []})}));
  t.mock.method(VendorOffer, "find", () => ({populate: () => ({lean: async () => [
    {price:1000, stock:"out_of_stock"}, {price:2800, shippingCost:150}
  ]})}));
  let calls = 0;
  t.mock.method(globalThis, "fetch", async url => {
    if (new URL(url).hostname === "serpapi.com") {
      calls++;
      return Response.json({shopping_results:[listing, listing, {...listing,title:"Bosch GSB 500", extracted_price:100}]});
    }
    const data = {...drill, "@type":"Product", offers:{price:"₹3,000", priceCurrency:"INR"}};
    return new Response('<script type="application/ld+json">' + JSON.stringify(data) + '</script>', {headers:{"content-type":"text/html"}});
  });
  const result = await run("https://example.com/product/bosch");
  assert.equal(result.marketplaceWarning, null);
  assert.equal(result.catalogWarning, null);
  assert.deepEqual(result.offers.map(o => o.total), [2900,2950,3000,3200,null]);
  const direct = await run("http://localhost:5173/product/bosch");
  assert.equal(direct.extractionSource,"catalog_direct");
  assert.deepEqual(direct.offers.map(o => o.total), [2900,2950,3200,null]);
  assert.equal(calls,1);
  delete process.env.SERPAPI_API_KEY;
  assert.match((await run("http://localhost:5173/product/bosch")).marketplaceWarning,/not configured/);
  process.env.SERPAPI_API_KEY = "test";
  globalThis.fetch.mock.mockImplementation(async () => Response.json({error:"quota"}));
  assert.match((await searchMarketplaces({name:"Other item"})).warning, /unavailable/);
});

test("reject mismatched models, voltage, packs and unsafe or foreign listings", () => {
  for (const title of ["Bosch GSB 6000","Case for Bosch GSB 600","Bosch GSB 600 Pack of 2","Other GSB 600"]) {
    assert.equal(matchesProduct(drill,title),false);
  }
  assert.equal(matchesProduct({...drill, name:"Bosch GSB 600 220V"}, "Bosch GSB 600 110V"),false);
  assert.deepEqual(shoppingOffers(drill,[{...listing,price:"$12"},{...listing,link:"javascript:void(0)"}]),[]);
});

test("Bosch retailer titles can use the tool series without an ordering code", () => {
  const tool = {name:"PRO GSB 600", brand:"Bosch Professional", model:"06011A03F0"};
  assert.equal(matchesProduct(tool, "Bosch GSB 600 Impact Drill 600W"), true);
  assert.equal(matchesProduct(tool, "Bosch GSB 6000 Impact Drill"), false);
  assert.equal(matchesProduct(tool, "Bosch GSB 600 06011A03F1"), false);
});

test("metadata honors stock and currency and decodes numeric entities", () => {
  const item = extractProductFromHtml('<h1>Motor&#44; ABB</h1><meta itemprop="price" content="200"><meta itemprop="priceCurrency" content="USD"><meta itemprop="availability" content="OutOfStock">',"https://example.com/item");
  assert.equal(item.name,"Motor, ABB");
  assert.equal(item.price,null);
  assert.equal(item.availability,"out_of_stock");
});
