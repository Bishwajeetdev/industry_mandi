import React from "react";
import { cn } from "../../lib/utils";

export function Badge({ className, variant = "default", children, ...props }) {
  const variants = {
    default: "bg-slate-100 text-slate-800 border-slate-200",
    oem: "bg-amber-50 text-amber-800 border-amber-300 font-semibold shadow-xs",
    verified: "bg-emerald-50 text-emerald-800 border-emerald-300 font-medium",
    primary: "bg-sky-50 text-sky-800 border-sky-200 font-medium",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-800 border-rose-200",
    telemetry: "bg-slate-900 text-emerald-400 border-slate-700 font-mono text-[11px]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs border tracking-tight transition-colors select-none",
        variants[variant] || variants.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;

