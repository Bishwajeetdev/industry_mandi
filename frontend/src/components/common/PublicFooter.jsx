import React from "react";
import { useLocation } from "react-router-dom";
import MarketFooter from "./MarketFooter";
import { isDashboardRoute } from "../../utils/dashboardRoutes";

function PublicFooter() {
  const { pathname } = useLocation();
  return pathname === "/" || isDashboardRoute(pathname) ? null : <MarketFooter />;
}


export default PublicFooter;
