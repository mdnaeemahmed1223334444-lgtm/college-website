"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getWhatsAppSessionQrAction,
  logoutWhatsAppSessionAction,
} from "@/features/communication/whatsapp-service";

interface Props {
  sessionId: string;
  title: string;
  subtitle?: string;
  ownerMeta?: {
    owner_type: "college" | "teacher";
    teacher_id?: string;
    teacher_name?: string;
  };
  initialConnected?: boolean;
  initialPhone?: string | null;
  autoFetchOnMount?: boolean;
  onStatusChange?: (info: {
    session_id: string;
    connected: boolean;
    phone?: string | null;
    status: string;
  }) => void;
}

export default function WhatsAppQrScannerCard({
  sessionId,
  title,
  subtitle,
  ownerMeta,
  initialConnected = false,
  initialPhone = null,
  autoFetchOnMount = false,
  onStatusChange,
}: Props) {
  const [connected, setConnected] = useState(initialConnected);
  const [phone, setPhone] = useState<string | null>(initialPhone);
  const [statusText, setStatusText] = useState<string>(initialConnected ? "connected" : "idle");
  const [authStorage, setAuthStorage] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchQrOrStatus = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await getWhatsAppSessionQrAction(sessionId, ownerMeta);
      if (!res.success && res.error) {
        setErrorMsg(res.error);
        setConnected(false);
      } else {
        setConnected(res.connected);
        setPhone(res.phone || null);
        setStatusText(res.status || "idle");
        setAuthStorage(res.auth_storage || null);
        setQrDataUrl(res.qr_data_url || null);
        if (res.connected) {
          setIsPolling(false);
        }
        onStatusChange?.({
          session_id: res.session_id,
          connected: res.connected,
          phone: res.phone,
          status: res.status,
        });
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to connect to WhatsApp server.");
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [sessionId, ownerMeta, onStatusChange]);

  // Reset when switching selected teacher/session
  useEffect(() => {
    setConnected(initialConnected);
    setPhone(initialPhone);
    setQrDataUrl(null);
    setErrorMsg(null);
    setIsPolling(false);
    if (autoFetchOnMount) {
      fetchQrOrStatus(false);
    }
  }, [sessionId, initialConnected, initialPhone, autoFetchOnMount, fetchQrOrStatus]);

  // Poll every 4.5s while QR is open until connected
  useEffect(() => {
    if (!isPolling || connected) return;
    const timer = setInterval(() => {
      fetchQrOrStatus(true);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPolling, connected, fetchQrOrStatus]);

  const handleStartQrScan = async () => {
    setIsPolling(true);
    await fetchQrOrStatus(false);
  };

  const handleLogout = async () => {
    if (
      !window.confirm(
        `Unlink WhatsApp from session "${sessionId}" and clear its saved Supabase credentials?`
      )
    ) {
      return;
    }
    setIsLoggingOut(true);
    setErrorMsg(null);
    try {
      const res = await logoutWhatsAppSessionAction(sessionId);
      if (res.success) {
        setConnected(false);
        setPhone(null);
        setQrDataUrl(null);
        setStatusText("logged_out");
        onStatusChange?.({
          session_id: sessionId,
          connected: false,
          phone: null,
          status: "logged_out",
        });
      } else {
        setErrorMsg(res.error || "Failed to log out.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Logout error.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
            <span>📱</span> {title}
          </h3>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-gray-100 text-gray-600 border-gray-200"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                }`}
              />
              {connected
                ? `Connected (+${phone || "Linked"})`
                : `Not Connected (${statusText})`}
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-mono font-bold">
              ☁️ Session: {sessionId}
            </span>

            {authStorage && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-semibold">
                {authStorage === "supabase" ? "Saved in Supabase" : "Local Disk"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartQrScan}
            disabled={isLoading}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {isLoading
              ? "⏳ Loading..."
              : connected
              ? "🔄 Refresh Status"
              : qrDataUrl
              ? "🔄 Refresh QR"
              : "📷 Show QR Code"}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            {isLoggingOut ? "⏳ Logging out..." : "🔄 Logout / Switch Number"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-semibold">
          ⚠️ {errorMsg}
        </div>
      )}

      {connected && (
        <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div className="text-xs text-emerald-900">
            <div className="font-extrabold">WhatsApp Linked &amp; Saved in Supabase</div>
            <div className="text-emerald-700 mt-0.5">
              Connected as <span className="font-mono font-bold">+{phone || "Active Device"}</span>. Session credentials are safely synced in Supabase Storage and will restore automatically.
            </div>
          </div>
        </div>
      )}

      {!connected && qrDataUrl && (
        <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/30 p-5 flex flex-col sm:flex-row items-center gap-5">
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt="WhatsApp Login QR Code"
              className="w-52 h-52 object-contain"
            />
          </div>
          <div className="space-y-2 text-xs text-gray-700">
            <h4 className="font-extrabold text-sm text-gray-900">
              Scan this QR Code directly with WhatsApp
            </h4>
            <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
              <li>
                Open <strong>WhatsApp</strong> on your phone.
              </li>
              <li>
                Tap <strong>Settings / Menu (⋮)</strong> → <strong>Linked Devices</strong>.
              </li>
              <li>
                Tap <strong>Link a Device</strong> and point your phone camera at this QR code.
              </li>
            </ol>
            <p className="text-[11px] text-emerald-700 font-semibold pt-1">
              {isPolling
                ? "🟢 Auto-checking every 4.5s — this page will update automatically as soon as you scan!"
                : "Click Refresh QR if the code expires."}
            </p>
          </div>
        </div>
      )}

      {!connected && !qrDataUrl && isPolling && !isLoading && (
        <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-center text-xs text-gray-600">
          ⏳ Waiting for WhatsApp engine to generate QR code for <code>{sessionId}</code>... (auto-refreshing)
        </div>
      )}
    </div>
  );
}
