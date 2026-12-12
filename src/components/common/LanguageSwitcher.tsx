"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

type SwitcherVariant = "topbar" | "header" | "student" | "teacher" | "light";

export default function LanguageSwitcher({
  variant = "light",
  className = "",
}: {
  variant?: SwitcherVariant;
  className?: string;
}) {
  const { locale, setLocale, isSwitching } = useLanguage();

  const containerStyles: Record<SwitcherVariant, string> = {
    topbar:
      "inline-flex items-center rounded-full border border-[#c5a46d]/45 bg-white/10 p-0.5 backdrop-blur-xs",
    header:
      "inline-flex items-center rounded-full border border-[#c5a46d]/50 bg-[#101f32]/85 p-0.5 shadow-sm",
    student:
      "inline-flex items-center rounded-xl border border-slate-200/90 bg-slate-100/90 p-0.5",
    teacher:
      "inline-flex items-center rounded-xl border border-emerald-200/90 bg-emerald-50/90 p-0.5",
    light:
      "inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 shadow-2xs",
  };

  const activeStyles: Record<SwitcherVariant, string> = {
    topbar: "bg-[#c5a46d] text-[#101f32] shadow-xs",
    header: "bg-[#c5a46d] text-[#101f32] shadow-xs",
    student: "bg-[#101f32] text-white shadow-2xs",
    teacher: "bg-[#064e3b] text-white shadow-2xs",
    light: "bg-[#101f32] text-white shadow-2xs",
  };

  const inactiveStyles: Record<SwitcherVariant, string> = {
    topbar: "text-gray-200 hover:text-white",
    header: "text-gray-200 hover:text-white",
    student: "text-slate-600 hover:text-slate-900",
    teacher: "text-emerald-800 hover:text-emerald-950",
    light: "text-slate-600 hover:text-slate-900",
  };

  const btnPadding =
    variant === "topbar"
      ? "px-2 py-0.5 text-[10px]"
      : variant === "student" || variant === "teacher"
      ? "px-2.5 py-1 text-[11px]"
      : "px-2.5 py-1 text-[11px]";

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`${containerStyles[variant]} ${isSwitching ? "opacity-75" : ""} transition-opacity shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={`rounded-full font-bold leading-none transition-all cursor-pointer ${btnPadding} ${
          variant === "student" || variant === "teacher" ? "!rounded-lg" : ""
        } ${locale === "en" ? activeStyles[variant] : inactiveStyles[variant]}`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("bn")}
        aria-pressed={locale === "bn"}
        className={`rounded-full font-bold leading-none transition-all cursor-pointer ${btnPadding} ${
          variant === "student" || variant === "teacher" ? "!rounded-lg" : ""
        } ${locale === "bn" ? activeStyles[variant] : inactiveStyles[variant]}`}
      >
        বাংলা
      </button>
    </div>
  );
}
