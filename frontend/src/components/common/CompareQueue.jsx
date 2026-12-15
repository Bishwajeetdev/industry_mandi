import React, { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/api";
import { fmt, getDisplayPrice, haveSameProductCategory } from "../../utils/helpers";
import { removeFromCompareQueue, addToCompareQueue, clearCompareQueue } from "../../utils/compareStorage";
import { INDUSTRIAL_CATALOG } from "../../utils/catalogData";
import Loading from "./Loading";
import {
  SlidersHorizontal,
  X,
  Plus,
  ArrowRight,
  Search,
  Trash2,
  ImageOff,
  Box,
  Layers,
  AlertCircle
} from "lucide-react";

function CompareQueue() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("compareProducts") || "[]");
    } catch {
      return [];
    }
  });
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const currentCategory = products[0]?.category;

  const compareNow = () => {
    if (products.length >= 2) {
      if (!haveSameProductCategory(products)) {
        alert(
          "Cannot compare products from different or unspecified categories. Remove products until all selected items share one category."
        );
        return;
      }
      const selectedIds = products.map((product) => product._id).join(",");
      setOpen(false);
      setShowPicker(false);
      navigate(`/compare?ids=${selectedIds}`);
    }
  };

  useEffect(() => {
    const handleCompareChange = (event) => {
      const next = event.detail?.products || [];
      setProducts(next);
      setOpen(next.length > 0);
      if (!next.length) setShowPicker(false);
    };
    window.addEventListener("compare-updated", handleCompareChange);
    return () => window.removeEventListener("compare-updated", handleCompareChange);
  }, [navigate]);

  useEffect(() => {
    if (!showPicker) return;
    setLoadingCatalog(true);
    const params = { limit: 50 };
    if (currentCategory) params.category = currentCategory;
    api
      .get("/products", { params })
      .then((r) => {
        setCatalogProducts(Array.isArray(r.data?.data?.items) ? r.data.data.items : []);
      })
      .catch(() => {
        setCatalogProducts([]);
      })
      .finally(() => {
        setLoadingCatalog(false);
      });
  }, [showPicker, currentCategory]);

  const availablePickerProducts = useMemo(() => {
    const currentIds = products.map((p) => String(p._id));
    const combined = [...catalogProducts];
    if (typeof INDUSTRIAL_CATALOG !== "undefined" && Array.isArray(INDUSTRIAL_CATALOG)) {
      INDUSTRIAL_CATALOG.forEach((item) => {
        if (!combined.some((p) => String(p._id) === String(item._id) || p.name === item.name)) {
          if (!currentCategory || item.category?.toLowerCase() === currentCategory.toLowerCase()) {
            combined.push(item);
          }
        }
      });
    }
    return combined.filter((p) => {
      if (currentIds.includes(String(p._id))) return false;
      if (
        currentCategory &&
        p.category &&
        p.category.trim().toLowerCase() !== currentCategory.trim().toLowerCase()
      )
        return false;
      if (!pickerSearch.trim()) return true;
      const term = pickerSearch.toLowerCase();
      return (
        (p.name && p.name.toLowerCase().includes(term)) ||
        (p.brand && p.brand.toLowerCase().includes(term)) ||
        (p.category && p.category.toLowerCase().includes(term)) ||
        (p.model && p.model.toLowerCase().includes(term))
      );
    });
  }, [catalogProducts, products, currentCategory, pickerSearch]);

  const handleAddProduct = (item) => {
    const next = addToCompareQueue(item);
    if (next) {
      setProducts(next);
      if (next.length >= 4) {
        setShowPicker(false);
      }
    }
  };

  const handleRemoveProduct = (productId) => {
    const next = removeFromCompareQueue(productId);
    setProducts(next);
    if (next.length === 0) {
      setOpen(false);
      setShowPicker(false);
    }
  };

  const handleClearAll = () => {
    clearCompareQueue();
    setProducts([]);
    setOpen(false);
    setShowPicker(false);
  };

  const openPicker = () => {
    if (products.length >= 4) return;
    setPickerSearch("");
    setShowPicker(true);
  };

  if (!open || products.length === 0) return null;

  return (
    <>
      <aside className="compare-dock" aria-label="SpecMatrix comparison" data-lenis-prevent="">
        <div className="dock-heading">
          <strong>SpecMatrix comparison</strong>
          <span aria-live="polite">{products.length} / 4</span>
          {currentCategory && <span className="dock-category">{currentCategory}</span>}
          <button type="button" onClick={handleClearAll} aria-label="Clear all" title="Clear all">
            <Trash2 size={16} /><span>Clear all</span>
          </button>
          <button type="button" onClick={() => setOpen(false)} aria-label="Minimize drawer">
            <X size={20} />
          </button>
        </div>

        <div className="dock-slots">
          {Array.from({ length: 4 }, (_, idx) => {
            const item = products[idx];
            if (!item) return (
              <button key={idx} type="button" onClick={openPicker} className="dock-empty">
                <Plus size={18} /> Add to compare
              </button>
            );
            const image = item.image || item.images?.[0]?.url || item.images?.[0];
            return (
              <div key={item._id || idx} className="dock-item">
                <div className="dock-thumb">
                  {image && <img key={image} src={image} alt="" onError={e => e.currentTarget.hidden = true} />}
                  <ImageOff size={18} aria-hidden="true" />
                </div>
                <div>
                  <strong title={item.name}>{item.name}</strong>
                  <span>{fmt(getDisplayPrice(item))}</span>
                </div>
                <button type="button" onClick={() => handleRemoveProduct(item._id)}
                  title={`Remove ${item.name}`} aria-label={`Remove ${item.name}`}>
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="dock-actions">
          {products.length === 4 ? <span>4 of 4 selected</span> : (
            <button type="button" onClick={openPicker}>
              <Plus size={16} /> {products.length === 1 ? "Add one more to compare" : "Browse more"}
            </button>
          )}
          <button type="button" onClick={compareNow} disabled={products.length < 2} className="dock-launch">
            Launch SpecMatrix ({products.length}) <ArrowRight size={17} />
          </button>
        </div>
      </aside>

      {/* Product Search & Picker Modal */}
      {showPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col max-h-[85vh] overflow-hidden animate-slide-up">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Product to SpecMatrix</h3>
                <p className="text-xs text-slate-500">
                  {currentCategory ? `Filtering within category: ${currentCategory}` : "Search industrial catalog"}
                </p>
              </div>
              <button
                aria-label="Close dialog" type="button"
                onClick={() => setShowPicker(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search by name, brand, or model..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-north-orange-deep"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingCatalog ? (
                <div className="p-8 text-center">
                  <Loading label="Fetching compatible machinery..." />
                </div>
              ) : !availablePickerProducts.length ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No matching compatible machinery found. Try clearing your search term.
                </div>
              ) : (
                availablePickerProducts.slice(0, 20).map((prod) => (
                  <div
                    key={prod._id}
                    className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={prod.image || prod.images?.[0]?.url || prod.images?.[0] || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=200&q=80"}
                        alt={prod.name}
                        className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{prod.name}</div>
                        <div className="text-[11px] text-slate-500">{prod.brand} • {fmt(getDisplayPrice(prod))}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddProduct(prod)}
                      className="px-3 py-1.5 rounded-lg bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-semibold shrink-0 shadow-2xs"
                    >
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CompareQueue;
