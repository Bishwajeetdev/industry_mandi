import React from "react";
import { cn } from "../../lib/utils";
import { PackageOpen } from "lucide-react";
import Button from "./Button";

export function EmptyState({
  icon: Icon = PackageOpen,
  title = "No items found",
  description = "Try adjusting your search criteria or filter options to discover products.",
  actionLabel,
  onAction,
  actionTo,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 md:p-12 text-center bg-white border border-dashed border-slate-200 rounded-2xl",
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4 shadow-xs">
        <Icon className="w-7 h-7 text-slate-500" />
      </div>
      <h3 className="text-base md:text-lg font-semibold text-slate-900 mb-1.5">{title}</h3>
      <p className="text-xs md:text-sm text-slate-500 max-w-sm mb-5">{description}</p>
      {actionLabel && (
        onAction ? (
          <Button variant="default" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : actionTo ? (
          <Button as="a" href={actionTo} variant="default" size="sm">
            {actionLabel}
          </Button>
        ) : null
      )}
    </div>
  );
}

export default EmptyState;

