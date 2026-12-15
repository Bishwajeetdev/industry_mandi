import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/api";
import { useAuth } from "../../context/AuthContext";
import { fmt, getDisplayPrice } from "../../utils/helpers";
import { notifyCartChanged, notifyWishlistChanged } from "../../utils/events";
import { addToCompareQueue, removeFromCompareQueue } from "../../utils/compareStorage";
import {
  Heart,
  ShoppingCart,
  SlidersHorizontal,
  ArrowUpRight,
  Sparkles,
  Check,
  Star,
  Cpu
} from "lucide-react";

function RecommendationCard({ product, reason, fallback }) {
  const { user } = useAuth();
  const [added, setAdded] = useState(() => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      return cart.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  });

  const getWishlistState = () => {
    try {
      const list = JSON.parse(localStorage.getItem("wishlist") || "[]");
      return list.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  };
  const [isWishlisted, setIsWishlisted] = useState(getWishlistState);

  const getCompareState = () => {
    try {
      const list = JSON.parse(localStorage.getItem("compareProducts") || "[]");
      return list.some((item) => String(item._id) === String(product._id));
    } catch {
      return false;
    }
  };
  const [isCompared, setIsCompared] = useState(getCompareState);

  useEffect(() => {
    const onWishlist = () => setIsWishlisted(getWishlistState());
    const onCart = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("cart") || "[]");
        setAdded(cart.some((item) => String(item._id) === String(product._id)));
      } catch {}
    };
    const onCompare = () => setIsCompared(getCompareState());

    window.addEventListener("wishlist-updated", onWishlist);
    window.addEventListener("cart-updated", onCart);
    window.addEventListener("compare-updated", onCompare);
    return () => {
      window.removeEventListener("wishlist-updated", onWishlist);
      window.removeEventListener("cart-updated", onCart);
      window.removeEventListener("compare-updated", onCompare);
    };
  }, [product._id]);

  const toggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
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
      } catch {}
    }

    const next = isAlready
      ? currentWishlist.filter((item) => String(item._id) !== String(product._id))
      : [...currentWishlist, product];
    localStorage.setItem("wishlist", JSON.stringify(next));
    notifyWishlistChanged(next);
    setIsWishlisted(!isAlready);
  };

  const handleToggleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCompared) {
      removeFromCompareQueue(product._id);
      setIsCompared(false);
    } else {
      const next = addToCompareQueue(product);
      if (next && next.some((p) => String(p._id) === String(product._id))) {
        setIsCompared(true);
      }
    }
  };

  const addToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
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
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const primary = (product.images || []).find((item) => item.isPrimary) || product.images?.[0];
  const imageUrl =
    typeof primary === "string"
      ? primary
      : primary?.url ||
        product.image ||
        "https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=800&q=80";

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col">
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Link to={`/product/${product.slug || product._id}`}>
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.src =
                "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80";
            }}
          />
        </Link>
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 text-white">
          <Cpu className="w-3 h-3" />
          <span>{fallback ? "Companion Tool" : "Spec Match"}</span>
        </span>
        <button
          type="button"
          onClick={toggleWishlist}
          title={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-colors shadow-xs ${
            isWishlisted
              ? "bg-rose-50 text-rose-600 border border-rose-200"
              : "bg-white/90 text-slate-500 hover:text-rose-600"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-rose-600" : ""}`} />
        </button>
      </div>

      <div className="p-3.5 flex flex-col flex-1">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
          <span className="font-semibold text-slate-700">{product.brand || product.category || "OEM Verified"}</span>
          <span className="flex items-center gap-0.5 text-amber-500 font-medium">
            <Star className="w-3 h-3 fill-amber-500" />
            <span>{product.rating || "4.8"}</span>
          </span>
        </div>

        <Link
          to={`/product/${product.slug || product._id}`}
          className="text-xs sm:text-sm font-bold text-slate-900 hover:text-north-orange-deep transition-colors line-clamp-1 text-decoration-none mb-1.5"
        >
          {product.name}
        </Link>

        {reason && (
          <div className="flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200/60 rounded-md px-2 py-1 mb-2">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{reason}</span>
          </div>
        )}

        <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900">{fmt(getDisplayPrice(product))}</div>
            <span className="text-[10px] text-slate-400 font-mono">
              {product.sku || (product._id ? `IM-${String(product._id).slice(-4).toUpperCase()}` : "")}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleCompare}
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                isCompared
                  ? "bg-sky-50 text-sky-700 border-sky-300"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
              title="Compare"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={addToCart}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                added ? "bg-emerald-600 text-white" : "bg-north-orange-deep hover:bg-north-charcoal text-white"
              }`}
              title="Add to cart"
            >
              {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
              <span>{added ? "Added" : "Cart"}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default RecommendationCard;
