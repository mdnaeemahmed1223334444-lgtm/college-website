"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  checkWhatsAppSessionStatusAction,
  getWhatsAppSessionQrAction,
  requestWhatsAppPairingCodeAction,
  logoutWhatsAppSessionAction,
} from "@/features/communication/whatsapp-service";

function formatDisplayPhone(phone?: string | null): string {
  if (!phone) return "";
  const cleaned = String(phone).trim().replace(/^\++/, "");
  return cleaned ? `+${cleaned}` : "";
}

interface Props {
  sessionId: string;
  title: string;
  subtitle?: string;
  defaultPhone?: string | null;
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

type LinkMethod = "code" | "qr";

export default function WhatsAppQrScannerCard({
  sessionId,
  title,
  subtitle,
  defaultPhone = "",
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

  // Link method toggle: "code" (1-phone friendly 8-digit pairing code) or "qr" (QR camera scan)
  const [linkMethod, setLinkMethod] = useState<LinkMethod>("code");

  // QR state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Pairing code state
  const [phoneInput, setPhoneInput] = useState<string>(defaultPhone || "");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Shared polling & logout state
  const [isPolling, setIsPolling] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Refs keep callbacks & session-switch effects completely stable even when parent components
  // pass inline ownerMeta / onStatusChange props and re-render on status updates!
  const ownerMetaRef = useRef(ownerMeta);
  const onStatusChangeRef = useRef(onStatusChange);
  const initialConnectedRef = useRef(initialConnected);
  const initialPhoneRef = useRef(initialPhone);
  const defaultPhoneRef = useRef(defaultPhone);
  const autoFetchOnMountRef = useRef(autoFetchOnMount);
  const mountedRef = useRef(true);
  const inFlightCountRef = useRef(0);
  const manualLoadCountRef = useRef(0);
  const activeSessionRef = useRef(sessionId);

  ownerMetaRef.current = ownerMeta;
  onStatusChangeRef.current = onStatusChange;
  initialConnectedRef.current = initialConnected;
  initialPhoneRef.current = initialPhone;
  defaultPhoneRef.current = defaultPhone;
  autoFetchOnMountRef.current = autoFetchOnMount;
  activeSessionRef.current = sessionId;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Lightweight read-only status check — NEVER restarts or interferes with an active pairing socket
  const checkStatusOnly = useCallback(
    async (silent = false) => {
      if (silent && inFlightCountRef.current > 0) return;
      inFlightCountRef.current += 1;
      const reqSession = sessionId;
      if (!silent) {
        manualLoadCountRef.current += 1;
        setIsLoading(true);
        setErrorMsg(null);
      }
      try {
        const res = await checkWhatsAppSessionStatusAction(reqSession, ownerMetaRef.current);
        if (!mountedRef.current || activeSessionRef.current !== reqSession) return;
        if (!res.success && res.error) {
          if (!silent) setErrorMsg(res.error);
        } else {
          setConnected(res.connected);
          setPhone(res.phone || null);
          setStatusText(res.status || "idle");
          setAuthStorage(res.auth_storage || null);
          if (res.connected) {
            setIsPolling(false);
            setPairingCode(null);
            setQrDataUrl(null);
          }
          onStatusChangeRef.current?.({
            session_id: res.session_id,
            connected: res.connected,
            phone: res.phone,
            status: res.status,
          });
        }
      } catch (err: any) {
        if (mountedRef.current && !silent) {
          setErrorMsg(err.message || "Failed to reach WhatsApp server.");
        }
      } finally {
        inFlightCountRef.current = Math.max(0, inFlightCountRef.current - 1);
        if (!silent) {
          manualLoadCountRef.current = Math.max(0, manualLoadCountRef.current - 1);
          if (mountedRef.current && manualLoadCountRef.current === 0) {
            setIsLoading(false);
          }
        }
      }
    },
    [sessionId]
  );

  const fetchQrOrStatus = useCallback(
    async (silent = false, forceQr = false) => {
      if (silent && inFlightCountRef.current > 0) return;
      inFlightCountRef.current += 1;
      const reqSession = sessionId;
      if (!silent) {
        manualLoadCountRef.current += 1;
        setIsLoading(true);
        setErrorMsg(null);
      }
      try {
        const res = await getWhatsAppSessionQrAction(reqSession, ownerMetaRef.current, forceQr);
        if (!mountedRef.current || activeSessionRef.current !== reqSession) return;
        if (!res.success && res.error) {
          if (!silent) setErrorMsg(res.error);
          setConnected(false);
        } else {
          setConnected(res.connected);
          setPhone(res.phone || null);
          setStatusText(res.status || "idle");
          setAuthStorage(res.auth_storage || null);
          if (res.connected) {
            setIsPolling(false);
            setPairingCode(null);
            setQrDataUrl(null);
          } else if (res.qr_data_url) {
            setQrDataUrl(res.qr_data_url);
          } else if (!silent) {
            setQrDataUrl(null);
          }
          onStatusChangeRef.current?.({
            session_id: res.session_id,
            connected: res.connected,
            phone: res.phone,
            status: res.status,
          });
        }
      } catch (err: any) {
        if (mountedRef.current && !silent) {
          setErrorMsg(err.message || "Failed to connect to WhatsApp server.");
        }
      } finally {
        inFlightCountRef.current = Math.max(0, inFlightCountRef.current - 1);
        if (!silent) {
          manualLoadCountRef.current = Math.max(0, manualLoadCountRef.current - 1);
          if (mountedRef.current && manualLoadCountRef.current === 0) {
            setIsLoading(false);
          }
        }
      }
    },
    [sessionId]
  );

  // Only reset when mounting or actually switching to a different teacher/session ID!
  useEffect(() => {
    setConnected(initialConnectedRef.current);
    setPhone(initialPhoneRef.current);
    setPhoneInput(defaultPhoneRef.current || "");
    setStatusText(initialConnectedRef.current ? "connected" : "idle");
    setQrDataUrl(null);
    setPairingCode(null);
    setCopiedCode(false);
    setErrorMsg(null);
    setIsPolling(false);
    if (autoFetchOnMountRef.current) {
      checkStatusOnly(false);
    }
  }, [sessionId, checkStatusOnly]);

  // Poll every 4s: use read-only /status during Phone Code mode, or /qr-data during QR Scan mode
  useEffect(() => {
    if (!isPolling || connected) return;
    const timer = setInterval(() => {
      if (linkMethod === "code") {
        checkStatusOnly(true);
      } else {
        fetchQrOrStatus(true, false);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [isPolling, connected, linkMethod, checkStatusOnly, fetchQrOrStatus]);

  const handleStartQrScan = async () => {
    setLinkMethod("qr");
    setPairingCode(null);
    setErrorMsg(null);
    setIsPolling(true);
    await fetchQrOrStatus(false, true);
  };

  const handleGeneratePairingCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) {
      setErrorMsg("Please enter your WhatsApp phone number first (e.g. 01712345678).");
      return;
    }

    setIsGeneratingCode(true);
    setErrorMsg(null);
    setCopiedCode(false);
    try {
      const res = await requestWhatsAppPairingCodeAction(sessionId, phoneInput, ownerMeta);
      if (!res.success) {
        setErrorMsg(res.error || "Failed to generate pairing code.");
      } else if (res.connected) {
        setConnected(true);
        setPhone(res.phone || null);
        setPairingCode(null);
        setIsPolling(false);
        onStatusChange?.({
          session_id: res.session_id,
          connected: true,
          phone: res.phone,
          status: res.status,
        });
      } else if (res.pairing_code) {
        setPairingCode(res.pairing_code);
        setStatusText(res.status || "pairing code ready");
        setAuthStorage(res.auth_storage || null);
        setIsPolling(true); // Auto-poll until user enters the code inside WhatsApp
      } else {
        setErrorMsg("Server did not return a pairing code. Please try again.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error generating pairing code.");
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleCopyCode = async () => {
    if (!pairingCode) return;
    const clean = pairingCode.replace(/-/g, "");
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // ignore clipboard errors
    }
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
        setPairingCode(null);
        setIsPolling(false);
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

  const codeParts = pairingCode ? pairingCode.split("-") : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <span>📱</span>
            <span className="truncate">{title}</span>
          </h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{subtitle}</p>}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                connected
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              {connected
                ? `Connected (${formatDisplayPhone(phone) || "Linked"})`
                : `Not Connected (${statusText})`}
            </span>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-mono font-bold">
              ☁️ Session: {sessionId}
            </span>

            {authStorage && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                {authStorage === "supabase" ? "Saved in Supabase" : "Local Disk"}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              linkMethod === "qr" && !connected
                ? fetchQrOrStatus(false, true)
                : checkStatusOnly(false)
            }
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-xs font-bold transition active:scale-95 cursor-pointer"
          >
            {isLoading ? "⏳ Checking..." : linkMethod === "qr" && !connected ? "🔄 Refresh QR" : "🔄 Refresh Status"}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isLoggingOut ? "⏳ Logging out..." : "🔄 Logout / Switch Number"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-semibold">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Connected State */}
      {connected && (
        <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <div className="text-xs text-emerald-950">
            <div className="font-extrabold">WhatsApp Linked &amp; Saved in Supabase</div>
            <div className="text-emerald-700 mt-0.5 leading-relaxed">
              Connected as{" "}
              <span className="font-mono font-bold">
                {formatDisplayPhone(phone) || "Active Device"}
              </span>.
              Session credentials are safely synced in Supabase Storage and restore automatically.
            </div>
          </div>
        </div>
      )}

      {/* Disconnected State: 2-Tab Login Switcher (Phone Code OR QR Scan) */}
      {!connected && (
        <div className="space-y-4">
          {/* Mode Tabs */}
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200/80"
            role="tablist"
            aria-label="WhatsApp Login Method"
          >
            <button
              type="button"
              role="tab"
              aria-selected={linkMethod === "code"}
              onClick={() => {
                setLinkMethod("code");
                setErrorMsg(null);
                if (!pairingCode) setIsPolling(false);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
                linkMethod === "code"
                  ? "bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>🔢</span>
              <span>Link with Phone Code</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[9px] font-black uppercase">
                1-Phone Easy
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={linkMethod === "qr"}
              onClick={handleStartQrScan}
              className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
                linkMethod === "qr"
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>📷</span>
              <span>Scan QR Code</span>
              <span className="rounded-full bg-slate-200/80 text-slate-600 px-2 py-0.5 text-[9px] font-bold uppercase">
                PC + Phone
              </span>
            </button>
          </div>

          {/* ── MODE 1: LINK WITH 8-DIGIT WHATSAPP PAIRING CODE (SINGLE PHONE FRIENDLY!) ── */}
          {linkMethod === "code" && (
            <div className="profile-panel-switch rounded-2xl border-2 border-emerald-200/90 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/30 p-4 sm:p-5 space-y-4">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <span>📲</span> Login on a Single Phone — No Camera / QR Needed!
                </h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Enter your WhatsApp phone number below to get an official <strong>8-character login code</strong>.
                  Copy the code, open WhatsApp on this same phone, and paste it to connect instantly.
                </p>
              </div>

              <form
                onSubmit={handleGeneratePairingCode}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="flex-1">
                  <label htmlFor={`wa-phone-${sessionId}`} className="sr-only">
                    WhatsApp Phone Number
                  </label>
                  <input
                    id={`wa-phone-${sessionId}`}
                    type="tel"
                    inputMode="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Enter WhatsApp number (e.g. 01712345678)"
                    required
                    className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-base sm:text-sm font-mono font-semibold text-slate-900 placeholder-slate-400 transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isGeneratingCode}
                  className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold shadow-sm active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                >
                  {isGeneratingCode
                    ? "⏳ Generating Code..."
                    : pairingCode
                    ? "🔄 Get New Code"
                    : "✨ Get Login Code"}
                </button>
              </form>

              {pairingCode && (
                <div className="profile-fade-up rounded-2xl border border-emerald-300 bg-white p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 block mb-1.5">
                        Your 8-Character WhatsApp Login Code
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {(codeParts.length === 2 ? codeParts : [pairingCode]).map((part, pIdx) => (
                          <div key={pIdx} className="flex items-center gap-1.5">
                            {pIdx > 0 && (
                              <span className="text-xl font-black text-slate-300 mx-0.5">–</span>
                            )}
                            {part.split("").map((ch, cIdx) => (
                              <span
                                key={`${pIdx}-${cIdx}`}
                                className="inline-flex h-11 w-9 sm:h-12 sm:w-10 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-50/70 font-mono text-lg sm:text-xl font-black text-slate-900 shadow-2xs"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className={`h-11 px-4 rounded-xl text-xs font-extrabold shadow-xs active:scale-95 transition-all cursor-pointer shrink-0 ${
                        copiedCode
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      {copiedCode ? "✓ Code Copied!" : "📋 Copy Code"}
                    </button>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-700 space-y-1.5">
                    <p className="font-extrabold text-slate-900">
                      How to enter this code on your phone:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1 leading-relaxed">
                      <li>
                        Tap <strong>Copy Code</strong> above, then open the <strong>WhatsApp</strong> app on your phone.
                      </li>
                      <li>
                        Tap <strong>Menu (⋮) / Settings</strong> → <strong>Linked Devices</strong> →{" "}
                        <strong>Link a Device</strong>.
                      </li>
                      <li>
                        At the bottom of the camera screen, tap{" "}
                        <strong className="text-emerald-800">“Link with phone number instead”</strong>.
                      </li>
                      <li>
                        Enter or paste the 8-character code above — WhatsApp will connect automatically!
                      </li>
                    </ol>
                  </div>

                  <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      Auto-checking every 4s — this page will turn green automatically once linked!
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── MODE 2: SCAN QR CODE ── */}
          {linkMethod === "qr" && (
            <div className="profile-panel-switch">
              {qrDataUrl ? (
                <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/30 p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="WhatsApp Login QR Code"
                      className="w-52 h-52 object-contain"
                    />
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    <h4 className="font-extrabold text-sm text-slate-900">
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
                        ? "🟢 Auto-checking every 4s — this page will update automatically as soon as you scan!"
                        : "Click Refresh Status if the QR code expires."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-3">
                  <p className="text-xs text-slate-600">
                    {isLoading || isPolling
                      ? `⏳ Waiting for WhatsApp engine to generate QR code for ${sessionId}...`
                      : "Click below to load the QR code for camera scanning."}
                  </p>
                  <button
                    type="button"
                    onClick={handleStartQrScan}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs active:scale-95 transition cursor-pointer disabled:opacity-50"
                  >
                    {isLoading ? "⏳ Loading QR..." : "📷 Load QR Code"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
