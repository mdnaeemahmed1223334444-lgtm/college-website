import Link from "next/link";
import { findNode, findParent } from "@/config/navigation";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeNavTitle, pick } from "@/lib/i18n/translations";

type Props = {
  href: string;
  /** Overrides (used by dynamic routes like /teacher/students/[studentId]) */
  title?: string;
  sections?: string[];
  backHref?: string;
  backLabel?: string;
};

/**
 * Clean, responsive Module Hub page used for category index pages and planned feature routes.
 * Admin routes (/admin/*) always stay strictly in English.
 */
export default async function PlaceholderPage({ href, title, sections, backHref, backLabel }: Props) {
  const isAdminRoute = href.startsWith("/admin");
  const locale = isAdminRoute ? "en" : await getServerLocale();

  const node = findNode(href);
  const parent = findParent(href);
  const back = backHref
    ? { href: backHref, title: backLabel ?? pick(locale, "Back", "ফিরে যান") }
    : parent
    ? { href: parent.href, title: localizeNavTitle(parent.href, parent.title, locale) }
    : null;
  const shownSections = sections ?? node?.sections;
  const rawTitle = title ?? node?.title ?? href;
  const pageTitle = title ? rawTitle : localizeNavTitle(href, rawTitle, locale);
  const hasChildren = Boolean(node?.children && node.children.length > 0);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5 sm:space-y-6">
      {/* Header Banner */}
      <div className="sp-enter profile-hero-sheen rounded-3xl border border-slate-200/90 bg-gradient-to-r from-[#101f32] via-[#1a3354] to-[#1e3a5f] p-5 sm:p-6 text-white shadow-md">
        {back && (
          <Link
            href={back.href}
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#dfc89f] hover:text-white mb-2.5 transition-colors"
          >
            <span>←</span>
            <span>{pick(locale, `Back to ${back.title}`, `${back.title}-এ ফিরে যান`)}</span>
          </Link>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {pageTitle}
            </h1>
            <p className="text-xs text-blue-100/85 mt-1 font-mono">{href}</p>
          </div>
          {hasChildren ? (
            <span className="self-start sm:self-auto rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-bold text-blue-100">
              {node!.children!.length} {pick(locale, "Sub-modules", "টি উপ-বিভাগ")}
            </span>
          ) : (
            <span className="self-start sm:self-auto rounded-full bg-[#c5a46d]/25 border border-[#c5a46d]/40 px-3 py-1 text-xs font-bold text-[#f0d9ad]">
              {pick(locale, "Module Ready for Configuration", "মডিউল প্রস্তুত রয়েছে")}
            </span>
          )}
        </div>
      </div>

      {/* Sub-module Interactive Grid */}
      {hasChildren && (
        <div className="grid gap-3 sm:gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {node!.children!.map((c, idx) => (
            <Link
              key={c.href}
              href={c.href}
              prefetch={false}
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
              className="sp-enter sp-card-interactive group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                  {localizeNavTitle(c.href, c.title, locale)}
                </p>
                <p className="text-[11px] text-slate-400 font-mono truncate mt-1">{c.href}</p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-[#101f32] group-hover:text-white text-slate-500 text-xs font-bold transition-all">
                →
              </span>
            </Link>
          ))}
        </div>
      )}

      {/* Planned Capabilities / Overview Checklist */}
      {shownSections && shownSections.length > 0 && (
        <div className="sp-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
            {pick(locale, "Included Module Capabilities", "অন্তর্ভুক্ত সুবিধাসমূহ")}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {shownSections.map((s) => (
              <li
                key={s}
                className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 border border-slate-100 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700"
              >
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
