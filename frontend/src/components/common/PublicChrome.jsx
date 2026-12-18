import SymbolIcon from "../../marketplace/Symbol";
import React from "react";
import { useLocation } from "react-router-dom";
import Header from "./Header";
import CartDrawer from "./CartDrawer";
import CompareQueue from "./CompareQueue";
import { isDashboardRoute } from "../../utils/dashboardRoutes";

function PublicChrome() {
  const { pathname } = useLocation();
  if (isDashboardRoute(pathname)) return null;

  return (
    <>
      <Header />
      <CartDrawer />
      <CompareQueue />
      <a className="whatsapp-float" href="https://wa.me/917903553221" target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp"><SymbolIcon className="bi bi-whatsapp" /></a>
    </>
  );
}

export default PublicChrome;
