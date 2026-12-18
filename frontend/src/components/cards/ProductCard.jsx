import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/api";
import { useAuth } from "../../context/AuthContext";
import { fmt, getDisplayPrice } from "../../utils/helpers";
import { notifyCartChanged, notifyWishlistChanged } from "../../utils/events";
import { addToCompareQueue } from "../../utils/compareStorage";
import {
  Heart,
  ShoppingCart,
  SlidersHorizontal,
  Check,
  CheckCircle2,
  Trash2,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  ImageOff,
  Star
} from "lucide-react";

function ProductCard({ product, selectable, onToggle, chosen, onRemove }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const getStoredWishlist = () => {
    try {
      const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
      return list.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  };
  const getStoredCart = () => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      return cart.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  };
  const getStoredCompare = () => {
    try {
      const list = JSON.parse(localStorage.getItem("compareProducts") || "[]");
      return list.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  };

  const [isWishlisted, setIsWishlisted] = useState(getStoredWishlist);
  const [cartAdded, setCartAdded] = useState(getStoredCart);
  const [isComparing, setIsComparing] = useState(chosen !== undefined ? chosen : getStoredCompare);

  useEffect(() => {
    if (chosen !== undefined) {
      setIsComparing(chosen);
    }
  }, [chosen]);

  useEffect(() => {
    setIsWishlisted(getStoredWishlist());
    setCartAdded(getStoredCart());
    if (chosen === undefined) {
      setIsComparing(getStoredCompare());
    }

    const onWishlist = () => setIsWishlisted(getStoredWishlist());
    const onCart = () => setCartAdded(getStoredCart());
    const onCompare = () => {
      if (chosen === undefined) setIsComparing(getStoredCompare());
    };

    window.addEventListener("wishlist-updated", onWishlist);
    window.addEventListener("cart-updated", onCart);
    window.addEventListener("compare-updated", onCompare);

    return () => {
      window.removeEventListener("wishlist-updated", onWishlist);
      window.removeEventListener("cart-updated", onCart);
      window.removeEventListener("compare-updated", onCompare);
    };
  }, [product._id, chosen]);

  const saveWishlist = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onRemove) {
      onRemove(product._id);
      return;
    }

    const currentWishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");
    const isAlready = currentWishlist.some((item) => String(item._id) === String(product._id));

    if (user?.role === "buyer" && product._id && product._id.length === 24) {
      try {
        const response = await api.post(`/buyer/wishlist/${product._id}`);
        const updatedList = Array.isArray(response.data?.data) ? response.data.data : [];
        localStorage.setItem("wishlist", JSON.stringify(updatedList));
        notifyWishlistChanged(updatedList);
        setIsWishlisted(updatedList.some((item) => String(item._id) === String(product._id)));
        return;
      } catch (err) {
        console.error("Wishlist sync error:", err);
      }
    }

    const next = isAlready
      ? currentWishlist.filter((item) => String(item._id) !== String(product._id))
      : [...currentWishlist, product];
    localStorage.setItem("wishlist", JSON.stringify(next));
    notifyWishlistChanged(next);
    setIsWishlisted(!isAlready);
  };

  const addToCart = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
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
    setTimeout(() => setCartAdded(false), 2000);
  };

  const handleCompare = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onToggle) {
      onToggle(product);
    } else {
      const next = addToCompareQueue(product);
      if (next && next.some((p) => String(p._id) === String(product._id))) {
        setIsComparing(true);
      } else {
        setIsComparing(false);
      }
    }
  };

  const primary =
    (product.images || []).find((x) => x.isPrimary) ||
    (product.images || [])[0],
    image = typeof primary === "string" ? primary : primary?.url || product.image;
  const [unavailableImage, setUnavailableImage] = useState(null);
  const displayPrice = getDisplayPrice(product);
  const isOEM = product.badge === "OEM VERIFIED" || product.isVerified;

  return (
    <article
      onClick={() => navigate(`/product/${product.slug || product._id}`)}
      className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer"
    >
      {/* Visual Image Container */}
      <div className="relative aspect-[4/3] w-full bg-slate-100/70 overflow-hidden flex items-center justify-center">
        {image && image !== unavailableImage ? (
          <img
            src={image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={() => setUnavailableImage(image)}
          />
        ) : (
          <span className="product-photo-fallback">
            <ImageOff size={26} aria-hidden="true"/>
            Image unavailable
          </span>
        )}

        {/* Verification / Stock Badge */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isOEM ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-slate-950 shadow-md">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
              <span>OEM Verified</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/85 backdrop-blur-xs text-white shadow-xs">
              <span>{product.badge || product.category || "Machinery"}</span>
            </span>
          )}
        </div>

        {/* Wishlist Heart Action */}
        <button
          type="button"
          onClick={saveWishlist}
          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all z-10 shadow-sm ${
            isWishlisted
              ? "bg-rose-50 text-rose-600 border border-rose-200"
              : "bg-white/90 text-slate-500 hover:text-rose-600 hover:bg-white"
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform ${
              isWishlisted ? "fill-rose-600 scale-110" : ""
            }`}
          />
        </button>

        {product.reviewCount > 0 && (
        <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/75 backdrop-blur-xs text-white text-[11px] font-medium flex items-center gap-1 shadow-xs">
          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
          <span>{product.rating}</span>
        </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        {/* Brand & SKU Header */}
        <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
          <span className="font-semibold text-slate-600 truncate">
            {product.brand || "Industrial OEM"}
          </span>
          <span className="text-[11px] font-mono text-slate-400 shrink-0">
            {product.sku || (product._id ? `IM-${product._id.slice(-5).toUpperCase()}` : "IM-001")}
          </span>
        </div>

        {/* Product Name */}
        <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 mb-2 group-hover:text-north-orange-deep transition-colors">
          {product.name}
        </h3>

        {/* Technical Specification Chips */}
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {Object.entries(product.specifications)
              .slice(0, 3)
              .map(([key, value]) => (
                <span
                  key={key}
                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono bg-slate-100 text-slate-700 border border-slate-200/60"
                >
                  <span className="text-slate-500 mr-1">{key}:</span>
                  <span className="font-medium text-slate-900">{String(value)}</span>
                </span>
              ))}
          </div>
        )}

        {/* Price & Commercial Terms */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-baseline justify-between gap-2">
          <div>
            <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              {fmt(displayPrice)}
            </div>
            {product.oldPrice && (
              <del className="text-xs text-slate-400 font-normal">
                {fmt(product.oldPrice)}
              </del>
            )}
          </div>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Excl. Taxes
          </span>
        </div>

        {/* Action Button Row */}
        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCompare}
            className={`h-9 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border ${
              isComparing
                ? "bg-sky-50 text-sky-700 border-sky-300 shadow-xs"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
            title="Add to SpecMatrix Comparison"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isComparing ? "Comparing" : "Compare"}</span>
          </button>

          <button
            type="button"
            onClick={addToCart}
            className={`h-9 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs ${
              cartAdded
                ? "bg-emerald-600 text-white"
                : "bg-north-orange-deep hover:bg-north-charcoal text-white"
            }`}
            title="Add equipment to procurement cart"
          >
            {cartAdded ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Procure</span>
              </>
            )}
          </button>
        </div>

        {/* Detail Link / Remove trigger */}
        <div className="mt-2.5 flex items-center justify-between text-xs pt-1">
          {onRemove ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(product._id);
              }}
              className="text-rose-600 hover:text-rose-700 font-medium flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove from list</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              Direct OEM Warranty
            </span>
          )}

          <span className="text-north-orange-deep group-hover:translate-x-0.5 transition-transform font-semibold text-xs flex items-center gap-0.5">
            Details
            <ArrowUpRight className="w-3 h-3" />
          </span>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
