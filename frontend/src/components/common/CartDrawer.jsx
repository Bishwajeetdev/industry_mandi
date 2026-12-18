import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { fmt, getDisplayPrice } from "../../utils/helpers";
import { ShoppingCart, X, ArrowRight, CheckCircle2, Box } from "lucide-react";

function CartDrawer() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);

  const loadCart = () =>
    setItems(
      JSON.parse(localStorage.getItem("cart") || "[]").map((item) => ({
        ...item,
        price: getDisplayPrice(item),
      }))
    );

  useEffect(() => {
    setOpen(false);
    const handleCartChange = () => {
      loadCart();
      setOpen(pathname !== "/cart");
    };
    window.addEventListener("cart-updated", handleCartChange);
    return () => window.removeEventListener("cart-updated", handleCartChange);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!open) return null;

  const itemCount = items.reduce((total, item) => total + (item.quantity || 1), 0);
  const total = items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      onClick={() => setOpen(false)}
      role="presentation"
    >
      <aside
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-up"
        role="dialog"
        aria-modal="true"
        aria-label="Procurement cart drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-north-orange-deep/10 text-north-orange-deep flex items-center justify-center">
              <ShoppingCart className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                Procurement Cart
              </h2>
              <span className="text-xs text-slate-500">
                {itemCount} {itemCount === 1 ? "unit" : "units"} queued
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Item List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {items.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Box className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">Your cart is currently empty</p>
              <p className="text-xs text-slate-400 mt-1">
                Explore the catalog to add verified industrial equipment.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const imgUrl =
                item.image ||
                item.images?.[0]?.url ||
                item.images?.[0] ||
                "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=200&q=80";

              return (
                <div
                  key={item._id}
                  className="p-3 rounded-xl border border-slate-200/90 hover:border-slate-300 bg-white shadow-2xs flex items-center justify-between gap-3"
                >
                  <img
                    src={imgUrl}
                    alt={item.name}
                    className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{item.name}</h4>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {item.quantity || 1} × {fmt(item.price)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-black text-slate-900">
                      {fmt((item.price || 0) * (item.quantity || 1))}
                    </div>
                    <span className="text-[9px] uppercase font-bold text-slate-400">Excl. GST</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Estimated Subtotal</span>
              <span className="text-sm font-black text-slate-900">{fmt(total)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Escrow milestone payment &amp; tax invoice included</span>
            </div>
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className="w-full h-11 rounded-xl bg-north-orange-deep hover:bg-north-charcoal text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 text-decoration-none"
            >
              <span>View Cart &amp; Place Order</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

export default CartDrawer;
