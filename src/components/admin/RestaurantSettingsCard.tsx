"use client";

import React, { useState, useEffect } from "react";
import { QrCode, Save, CheckCircle, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getRestaurantConfig, updateRestaurantConfig, RestaurantConfigData } from "@/lib/supabase/config";

export const RestaurantSettingsCard: React.FC = () => {
  const [config, setConfig] = useState<RestaurantConfigData>({
    name: "Fast N Fresh Cafe",
    tagline: "Fresh Food & Beverages",
    upiId: "fastnfresh@okicici",
    upiName: "Fast N Fresh Cafe",
    gstin: "07AAAAA0000A1Z5",
    phone: "9876543210",
    address: "Main Market, Food Street",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    getRestaurantConfig()
      .then(setConfig)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedSuccess(false);

    try {
      const updated = await updateRestaurantConfig(config);
      setConfig(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  const previewPayload = `upi://pay?pa=${encodeURIComponent(config.upiId)}&pn=${encodeURIComponent(config.upiName)}&am=100.00&cu=INR&tn=Fast+N+Fresh+Test`;

  if (loading) {
    return <div className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
            <QrCode className="w-4 h-4" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">UPI QR &amp; Billing Settings</h2>
            <p className="text-xs text-slate-500">
              Update cafe UPI ID; changes sync live to all Waiter POS terminals
            </p>
          </div>
        </div>

        {savedSuccess && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl flex items-center space-x-1">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Updated &amp; Synced!</span>
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="text-xs text-rose-600 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Merchant UPI ID (VPA) *
              </label>
              <input
                type="text"
                value={config.upiId}
                onChange={(e) => setConfig({ ...config, upiId: e.target.value })}
                placeholder="e.g. 9876543210@paytm or fastnfresh@okicici"
                required
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 font-mono text-xs px-3 py-2 rounded-xl focus:bg-white focus:border-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                QR code in Waiter section auto-updates with this VPA
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Payee Account Name *
              </label>
              <input
                type="text"
                value={config.upiName}
                onChange={(e) => setConfig({ ...config, upiName: e.target.value })}
                placeholder="e.g. Fast N Fresh Cafe"
                required
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs px-3 py-2 rounded-xl focus:bg-white focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Cafe Phone Number
              </label>
              <input
                type="tel"
                value={config.phone}
                onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                placeholder="e.g. 9876543210"
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 font-mono text-xs px-3 py-2 rounded-xl focus:bg-white focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                GSTIN / Tax ID
              </label>
              <input
                type="text"
                value={config.gstin}
                onChange={(e) => setConfig({ ...config, gstin: e.target.value })}
                placeholder="e.g. 07AAAAA0000A1Z5"
                className="w-full bg-slate-50 border border-slate-300 text-slate-900 font-mono text-xs px-3 py-2 rounded-xl focus:bg-white focus:border-amber-500"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition-all"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? "Updating..." : "Save UPI Settings"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-center">
          <span className="text-[10px] font-bold uppercase text-slate-500">Live QR Preview</span>
          <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-xs">
            <QRCodeSVG value={previewPayload} size={110} level="M" />
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-900 truncate max-w-[170px]">
            {config.upiId}
          </span>
          <span className="text-[10px] text-slate-500">
            Scan to test with Google Pay / PhonePe
          </span>
        </div>
      </form>
    </div>
  );
};
