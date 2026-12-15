import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { notifyWishlistChanged } from "../utils/events";
import ProductCard from "../components/cards/ProductCard";
import Loading from "../components/common/Loading";
import ErrorState from "../components/common/ErrorState";
import EmptyState from "../components/ui/EmptyState";
import { Heart, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";

function Wishlist() {
  const [state, setState] = useState({ loading: true, items: [], error: "" });

  const load = () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    api
      .get("/buyer/wishlist")
      .then((r) =>
        setState({
          loading: false,
          items: Array.isArray(r.data?.data) ? r.data.data : [],
          error: "",
        })
      )
      .catch((e) =>
        setState({
          loading: false,
          items: [],
          error: e.response?.data?.message || e.message,
        })
      );
  };

  useEffect(() => {
    load();
  }, []);

  const remove = (id) =>
    api
      .post(`/buyer/wishlist/${id}`)
      .then((response) => {
        const next = Array.isArray(response.data?.data) ? response.data.data : [];
        notifyWishlistChanged(next);
        load();
      })
      .catch((e) =>
        setState((s) => ({
          ...s,
          error: e.response?.data?.message || e.message,
        }))
      );

  if (state.loading) return <Loading label="Loading your shortlisted equipment…" />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;

  return (
    <div className="bg-north-bg min-h-screen text-slate-800 antialiased pb-24">
      {/* Page Header */}
      <div className="bg-north-charcoal text-white border-b border-slate-800 py-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Link to="/" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
              Home
            </Link>
            <span>/</span>
            <Link to="/products" className="text-slate-400 hover:text-white transition-colors text-decoration-none">
              Machinery Catalog
            </Link>
            <span>/</span>
            <span className="text-amber-400 font-medium">Shortlist</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                Shortlisted Industrial Machinery
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-xl">
                Track volume pricing updates, inventory arrivals, and OEM test reports for saved equipment models.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400 self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{state.items.length} Units Saved</span>
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-8">
        {!state.items.length ? (
          <EmptyState
            icon={Heart}
            title="Your shortlist is currently empty"
            description="Browse through our catalog and click the heart icon on any machinery card to bookmark it for team evaluation."
            actionLabel="Discover Industrial Machinery"
            actionTo="/products"
          />
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Shortlisted Units ({state.items.length})
              </span>
              <Link
                to="/compare"
                className="text-xs font-bold text-north-orange-deep hover:underline flex items-center gap-1 text-decoration-none"
              >
                <span>Compare Specs in SpecMatrix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {state.items.map((p) => (
                <ProductCard key={p._id} product={p} onRemove={remove} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Wishlist;
