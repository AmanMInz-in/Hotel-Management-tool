"use client";

import React from "react";
import { ArrowLeft, Wifi, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

interface MobileAppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  roleBadge?: string;
  rightAction?: React.ReactNode;
}

export const MobileAppBar: React.FC<MobileAppBarProps> = ({
  title,
  subtitle,
  onBack,
  showBack = false,
  roleBadge,
  rightAction,
}) => {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch {
      router.push("/login");
    }
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3.5 flex items-center justify-between shrink-0 select-none shadow-xs">
      <div className="flex items-center space-x-2.5 overflow-hidden">
        {showBack && (
          <button
            onClick={onBack || (() => router.back())}
            aria-label="Go back"
            className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-slate-900 active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>
        )}
        <div className="overflow-hidden">
          <h1 className="text-sm font-bold text-slate-900 truncate tracking-tight flex items-center">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-slate-500 font-medium truncate leading-tight">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        {/* Live POS Sync Dot */}
        <div className="flex items-center space-x-1.5 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden xs:inline">Online</span>
        </div>

        {/* Role Tag */}
        {roleBadge && (
          <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800">
            {roleBadge}
          </span>
        )}

        {/* Custom Action or Quick Logout */}
        {rightAction ? (
          rightAction
        ) : (
          <button
            onClick={handleLogout}
            title="Sign out of terminal"
            className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-rose-600 active:scale-95 transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </header>
  );
};
