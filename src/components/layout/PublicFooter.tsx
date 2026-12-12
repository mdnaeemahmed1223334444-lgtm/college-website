import Link from "next/link";
import { getFooterSettings, getSocialLinksSettings, getBrandingSettings } from "@/features/website/queries";
import type { BrandingSettings } from "@/features/website/types";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, localizeMotto, pick } from "@/lib/i18n/translations";

export default async function PublicFooter({
  branding: propBranding,
}: {
  branding?: BrandingSettings;
} = {}) {
  const [footer, social, fetchedBranding, locale] = await Promise.all([
    getFooterSettings(),
    getSocialLinksSettings(),
    propBranding ? Promise.resolve(propBranding) : getBrandingSettings(),
    getServerLocale(),
  ]);

  const branding = propBranding || fetchedBranding;
  const rawCollegeName = branding.collegeName || "Hedayet Rashida Memorial Degree College";
  const collegeName = localizeCollegeName(locale, rawCollegeName);
  const shortName = branding.shortName || "HRMDC";
  const logoUrl = branding.logoUrl;
  const motto = localizeMotto(locale, branding.motto);
  const initialLetter = (shortName || rawCollegeName || "H").charAt(0).toUpperCase();

  // If the stored footer text still mentions old placeholder names, replace them seamlessly
  const sanitize = (text: string) =>
    text
      .replace(/Dhaka Model College/g, collegeName)
      .replace(/Haji Rahmatullah Model Degree College/g, collegeName);

  const isDefaultAbout =
    !footer.aboutText ||
    footer.aboutText.toLowerCase().includes("dedicated to academic excellence");

  const aboutText =
    locale === "bn" && isDefaultAbout
      ? `${collegeName}-এ উচ্চ মাধ্যমিক ও ডিগ্রি শিক্ষায় একাডেমিক উৎকর্ষতা, নৈতিক মূল্যবোধ এবং আধুনিক প্রযুক্তিগত দক্ষতা গড়ে তুলতে আমরা প্রতিশ্রুতিবদ্ধ।`
      : footer.aboutText
      ? sanitize(footer.aboutText)
      : `Dedicated to academic excellence, moral integrity, and technological competence for higher secondary education at ${collegeName}.`;

  const copyrightText =
    locale === "bn"
      ? `© ${new Date().getFullYear()} ${collegeName}। সর্বস্বত্ব সংরক্ষিত।`
      : footer.copyrightText
      ? sanitize(footer.copyrightText)
      : `© ${new Date().getFullYear()} ${collegeName}. All rights reserved.`;

  return (
    <footer className="site-footer" id="contact">
      <div className="max-w-7xl mx-auto px-4">
        <div className="footer-grid">
          {/* Col 1: About & Logo */}
          <div className="footer-about">
            <Link href="/" className="logo flex items-center gap-3 text-white group mb-3">
              {logoUrl ? (
                <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full overflow-hidden bg-white/5 border-2 border-[#c5a46d]/70 flex items-center justify-center p-0.5 shrink-0 backdrop-blur-xs transition-all duration-300 group-hover:scale-105 group-hover:border-[#dfc89f] shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl}
                    alt={collegeName}
                    className="h-full w-full object-cover rounded-full"
                  />
                </div>
              ) : (
                <div className="logo-symbol shrink-0">
                  <span>{initialLetter}</span>
                </div>
              )}
              <div className="logo-text">
                <strong className="font-serif text-xl font-medium tracking-tight block text-white leading-tight">
                  {collegeName}
                </strong>
                <small className="text-[#dfc89f] text-[9px] tracking-[2px] uppercase block font-semibold truncate max-w-[280px]">
                  {shortName && shortName !== collegeName ? `${shortName} • ` : ""}
                  {motto}
                </small>
              </div>
            </Link>

            <p>{aboutText}</p>

            {/* Social links */}
            <div className="flex flex-wrap gap-2 mt-5">
              {social.facebook && (
                <a
                  href={social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 text-[11px] bg-white/5 border border-white/10 hover:border-[#c5a46d] hover:text-[#dfc89f] transition-colors"
                >
                  Facebook
                </a>
              )}
              {social.youtube && (
                <a
                  href={social.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 text-[11px] bg-white/5 border border-white/10 hover:border-[#c5a46d] hover:text-[#dfc89f] transition-colors"
                >
                  YouTube
                </a>
              )}
              {social.linkedin && (
                <a
                  href={social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 text-[11px] bg-white/5 border border-white/10 hover:border-[#c5a46d] hover:text-[#dfc89f] transition-colors"
                >
                  LinkedIn
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="footer-col">
            <h4>{pick(locale, "Quick Links", "দ্রুত লিংক")}</h4>
            <Link href="/">{pick(locale, "Home", "হোম")}</Link>
            <Link href="/about/overview">{pick(locale, "About Us", "আমাদের সম্পর্কে")}</Link>
            <Link href="/academic/courses">{pick(locale, "Academic Programs", "একাডেমিক প্রোগ্রাম")}</Link>
            <Link href="/academic/class-routine">{pick(locale, "Class Routine", "ক্লাস রুটিন")}</Link>
            <Link href="/gallery">{pick(locale, "Campus Photo Gallery", "ক্যাম্পাস ফটো গ্যালারি")}</Link>
          </div>

          {/* Col 3: Information & Portals */}
          <div className="footer-col">
            <h4>{pick(locale, "Information", "তথ্য ও পোর্টাল")}</h4>
            <Link href="/notices">{pick(locale, "Latest Notices & Circulars", "সাম্প্রতিক নোটিশ ও বিজ্ঞপ্তি")}</Link>
            <Link href="/admission/apply">{pick(locale, "Online Admission Application", "অনলাইন ভর্তি আবেদন")}</Link>
            <Link href="/academic/academic-calendar">{pick(locale, "Academic Calendar", "একাডেমিক ক্যালেন্ডার")}</Link>
            <Link href="/information/holidays">{pick(locale, "Holidays List", "ছুটির তালিকা")}</Link>
            <Link href="/login">{pick(locale, "Portal Login (Student / Teacher)", "পোর্টাল লগইন (শিক্ষার্থী / শিক্ষক)")}</Link>
          </div>

          {/* Col 4: Contact Us */}
          <div className="footer-col">
            <h4>{pick(locale, "Contact Campus", "ক্যাম্পাস যোগাযোগ")}</h4>
            <span className="block text-[#a7b0bc] text-xs mb-3 leading-relaxed">
              {footer.address || "Mirpur-12, Dhaka-1216, Bangladesh"}
            </span>
            {footer.phone && (
              <a href={`tel:${footer.phone}`} className="!mb-2">
                📞 {footer.phone}
              </a>
            )}
            {footer.email && (
              <a href={`mailto:${footer.email}`} className="!mb-2">
                ✉️ {footer.email}
              </a>
            )}
            {footer.emergencyHelpline && (
              <span className="block text-[#dfc89f] text-xs mt-3 font-semibold">
                🚨 {pick(locale, "Helpline", "জরুরি হেল্পলাইন")}: {footer.emergencyHelpline}
              </span>
            )}
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <span>{copyrightText}</span>
          <span className="text-[#a7b0bc]">
            {pick(locale, "Designed with Academic Excellence.", "শিক্ষাগত উৎকর্ষতার লক্ষ্যে নির্মিত।")}
          </span>
        </div>
      </div>
    </footer>
  );
}
