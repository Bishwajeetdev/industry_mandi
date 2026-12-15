import React, { useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Protected from "./components/common/Protected";
import RouteBoundary from "./components/common/RouteBoundary";
import PublicChrome from "./components/common/PublicChrome";
import PublicFooter from "./components/common/PublicFooter";
import SmoothScrollEffects from "./components/common/SmoothScrollEffects";

// Pages
import Home from "./pages/Home";
const About = React.lazy(() => import("./pages/About"));
const Contact = React.lazy(() => import("./pages/Contact"));
const Products = React.lazy(() => import("./pages/Products"));
const Product = React.lazy(() => import("./pages/ProductDetail"));
const Compare = React.lazy(() => import("./pages/Compare"));
const PriceFinder = React.lazy(() => import("./pages/PriceFinder"));
const AuthPage = React.lazy(() => import("./pages/AuthPage"));
const CartPage = React.lazy(() => import("./pages/CartPage"));
const Wishlist = React.lazy(() => import("./pages/Wishlist"));

// Account Pages
const Account = React.lazy(() => import("./pages/account/Account"));
const BuyerAccountDashboard = React.lazy(() => import("./pages/account/BuyerAccountDashboard"));

// Admin Pages
const Dashboard = React.lazy(() => import("./pages/vendor/Dashboard"));
const AdminProductCreate = React.lazy(() => import("./pages/admin/AdminProductCreate"));
const AdminAnalyticsPage = React.lazy(() => import("./pages/admin/AdminAnalyticsPage"));
const AdminAIPage = React.lazy(() => import("./pages/admin/AdminAIPage"));
const AdminNotificationsPage = React.lazy(() => import("./pages/admin/AdminNotificationsPage"));
const AdminSettingsPage = React.lazy(() => import("./pages/admin/AdminSettingsPage"));
const AdminVendorRecords = React.lazy(() => import("./pages/admin/AdminVendorRecords"));
const AdminList = React.lazy(() => import("./pages/admin/AdminList"));

// Vendor Pages
const VendorSettingsPage = React.lazy(() => import("./pages/vendor/VendorSettingsPage"));
const ProductSubmission = React.lazy(() => import("./pages/vendor/ProductSubmission"));
const VendorTools = React.lazy(() => import("./pages/vendor/VendorTools"));
const PairExistingProduct = React.lazy(() => import("./pages/vendor/PairExistingProduct"));
const VendorWorkspacePage = React.lazy(() => import("./pages/vendor/VendorWorkspacePage"));

export function App() {
  const pageRef = useRef(null);

  return (
    <AuthProvider>
      <BrowserRouter>
        <SmoothScrollEffects pageRef={pageRef} />
        <PublicChrome />
        <div ref={pageRef}>
          <RouteBoundary>
            <React.Suspense fallback={<div className="nl-pending" role="status">Loading…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/products" element={<Products />} />
              <Route path="/product/:slug" element={<Product />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/price-finder" element={<PriceFinder />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage register />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/buyer/account"
                element={
                  <Protected roles={["buyer"]}>
                    <BuyerAccountDashboard />
                  </Protected>
                }
              />
              <Route
                path="/account"
                element={
                  <Protected roles={["buyer", "vendor"]}>
                    <Account />
                  </Protected>
                }
              />
              <Route
                path="/wishlist"
                element={
                  <Protected roles={["buyer"]}>
                    <Wishlist />
                  </Protected>
                }
              />
              <Route
                path="/admin"
                element={
                  <Protected roles={["admin"]}>
                    <Dashboard />
                  </Protected>
                }
              />
              <Route
                path="/admin/products/add"
                element={
                  <Protected roles={["admin"]}>
                    <AdminProductCreate />
                  </Protected>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <Protected roles={["admin"]}>
                    <AdminAnalyticsPage />
                  </Protected>
                }
              />
              <Route
                path="/admin/ai"
                element={
                  <Protected roles={["admin"]}>
                    <AdminAIPage />
                  </Protected>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <Protected roles={["admin"]}>
                    <AdminNotificationsPage />
                  </Protected>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <Protected roles={["admin"]}>
                    <AdminSettingsPage />
                  </Protected>
                }
              />
              <Route
                path="/admin/vendors"
                element={
                  <Protected roles={["admin"]}>
                    <AdminVendorRecords />
                  </Protected>
                }
              />
              <Route
                path="/admin/:resource"
                element={
                  <Protected roles={["admin"]}>
                    <AdminList />
                  </Protected>
                }
              />
              <Route
                path="/vendor"
                element={
                  <Protected roles={["vendor"]}>
                    <Dashboard />
                  </Protected>
                }
              />
              <Route
                path="/vendor/settings"
                element={
                  <Protected roles={["vendor"]}>
                    <VendorSettingsPage />
                  </Protected>
                }
              />
              <Route
                path="/vendor/products"
                element={
                  <Protected roles={["vendor"]}>
                    <ProductSubmission />
                  </Protected>
                }
              />
              <Route
                path="/vendor/products/add"
                element={
                  <Protected roles={["vendor"]}>
                    <ProductSubmission />
                  </Protected>
                }
              />
              <Route
                path="/vendor/offers"
                element={
                  <Protected roles={["vendor"]}>
                    <VendorTools mode="offers" />
                  </Protected>
                }
              />
              <Route
                path="/vendor/pairing"
                element={
                  <Protected roles={["vendor"]}>
                    <PairExistingProduct />
                  </Protected>
                }
              />
              <Route
                path="/vendor/orders"
                element={
                  <Protected roles={["vendor"]}>
                    <VendorWorkspacePage section="orders" />
                  </Protected>
                }
              />
              <Route
                path="/vendor/store"
                element={
                  <Protected roles={["vendor"]}>
                    <VendorWorkspacePage section="store" />
                  </Protected>
                }
              />
              <Route
                path="/dashboard/buyer"
                element={
                  <Protected roles={["buyer"]}>
                    <Dashboard />
                  </Protected>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </React.Suspense>
          </RouteBoundary>
        </div>
        <PublicFooter />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
