const dashboardPrefixes = ["/admin", "/vendor", "/account", "/buyer/account", "/dashboard/buyer"];

export function isDashboardRoute(pathname) {
  const path = pathname.toLowerCase();
  return dashboardPrefixes.some(prefix => path === prefix || path.startsWith(prefix + "/"));
}
