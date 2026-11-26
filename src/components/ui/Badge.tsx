import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "available" | "occupied" | "bill" | "cleaning" | "neutral" | "danger" | "addon";
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className,
  variant = "neutral",
  size = "md",
  ...props
}) => {
  const sizeStyles = {
    sm: "px-2 py-0.5 text-[11px] font-medium tracking-wide",
    md: "px-2.5 py-1 text-xs font-bold tracking-wide uppercase",
  };

  const variantStyles = {
    available: "bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold",
    occupied: "bg-amber-50 text-amber-800 border border-amber-200 font-bold",
    bill: "bg-rose-50 text-rose-800 border border-rose-200 font-bold",
    cleaning: "bg-sky-50 text-sky-800 border border-sky-200 font-bold",
    danger: "bg-rose-50 text-rose-700 border border-rose-200 font-bold",
    neutral: "bg-slate-100 text-slate-700 border border-slate-200 font-bold",
    addon: "bg-amber-100 text-amber-900 border border-amber-300 font-black",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-lg select-none whitespace-nowrap",
        sizeStyles[size],
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
