import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getBrandingSettings, getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, pick, toBanglaDigits } from "@/lib/i18n/translations";

export default async function AboutSection() {
  const [branding, homepage, locale] = await Promise.all([
    getBrandingSettings(),
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const aboutCfg = homepage.aboutSection;

  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const estYear = parseInt(branding.establishedYear, 10);
  const currentYear = new Date().getFullYear();
  const legacyYears =
    !isNaN(estYear) && estYear > 1900 && estYear <= currentYear
      ? currentYear - estYear
      : 28;
  const autoBadge = `${locale === "bn" ? toBanglaDigits(legacyYears) : legacyYears}+`;
  const customBadge =
    locale === "bn"
      ? aboutCfg?.badgeNumberBn?.trim()
      : aboutCfg?.badgeNumberEn?.trim();
  const displayLegacyBadge = customBadge || autoBadge;

  const mainPhoto =
    homepage.aboutMainImageUrl ||
    "https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=1000&q=85";

  const secondaryPhoto =
    homepage.aboutSecondaryImageUrl ||
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=600&q=85";

  const points =
    locale === "bn"
      ? aboutCfg?.pointsBn && aboutCfg.pointsBn.filter(Boolean).length > 0
        ? aboutCfg.pointsBn.filter(Boolean)
        : [
            "অভিজ্ঞ শিক্ষকমণ্ডলী",
            "আধুনিক গবেষণাগার",
            "শিক্ষার্থীর সার্বিক বিকাশ",
            "একাডেমিক উৎকর্ষতা",
          ]
      : aboutCfg?.pointsEn && aboutCfg.pointsEn.filter(Boolean).length > 0
      ? aboutCfg.pointsEn.filter(Boolean)
      : [
          "Dedicated Faculty",
          "Modern Laboratories",
          "Student Development",
          "Academic Excellence",
        ];

  const eyebrowText =
    locale === "bn"
      ? aboutCfg?.eyebrowBn || "আমাদের প্রতিষ্ঠান সম্পর্কে"
      : aboutCfg?.eyebrowEn || "About Our Institution";

  const titleText =
    locale === "bn"
      ? aboutCfg?.titleBn || "আগামীর দক্ষ নেতৃত্ব গড়ে তোলার প্রত্যয়ে"
      : aboutCfg?.titleEn || "Shaping Tomorrow's Leaders Today";

  const p1Default =
    locale === "bn"
      ? `${collegeName}-এ আমরা বিশ্বাস করি প্রতিটি শিক্ষার্থীর মধ্যেই অসাধারণ কিছু অর্জনের সম্ভাবনা রয়েছে। আমাদের প্রতিষ্ঠান এমন একটি শিক্ষাবান্ধব পরিবেশ নিশ্চিত করে যেখানে কৌতূহল উৎসাহিত হয়, শৃঙ্খলা চর্চা হয় এবং জ্ঞানার্জন সর্বোচ্চ গুরুত্ব পায়।`
      : `At ${collegeName}, we believe every student has the potential to achieve something extraordinary. Our institution provides an environment where curiosity is encouraged, discipline is cultivated, and knowledge is valued above all.`;

  const p1Text =
    (locale === "bn" ? aboutCfg?.paragraph1Bn?.trim() : aboutCfg?.paragraph1En?.trim()) ||
    p1Default;

  const p2Text =
    (locale === "bn" ? aboutCfg?.paragraph2Bn?.trim() : aboutCfg?.paragraph2En?.trim()) ||
    (locale === "bn"
      ? "নিবেদিতপ্রাণ শিক্ষকমণ্ডলী, আধুনিক মাল্টিমিডিয়া শ্রেণিকক্ষ, উন্নত বিজ্ঞান ও কম্পিউটার ল্যাব এবং সমৃদ্ধ সহশিক্ষা কার্যক্রমের মাধ্যমে আমরা শিক্ষার্থীদের আত্মবিশ্বাসী, দায়িত্বশীল ও সফল নাগরিক হিসেবে গড়ে তুলি।"
      : "Through dedicated educators, modern multimedia classrooms, advanced science and computer labs, and a vibrant co-curricular culture, we guide students to become confident, responsible, and accomplished leaders of the nation.");

  const badgeLabel =
    locale === "bn"
      ? aboutCfg?.badgeLabelBn || "বছরের ঐতিহ্য"
      : aboutCfg?.badgeLabelEn || "Years of Legacy";

  const ctaText =
    locale === "bn"
      ? aboutCfg?.ctaTextBn || "আমাদের সম্পর্কে আরও জানুন ↗"
      : aboutCfg?.ctaTextEn || "DISCOVER OUR STORY ↗";

  const ctaLink = aboutCfg?.ctaLink || "/about/overview";

  return (
    <section className="section" id="about">
      <div className="max-w-7xl mx-auto px-4 about-grid">
        {/* Left: Overlapping Photos & Floating Badge */}
        <div className="about-images reveal-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="about-main-img"
            src={mainPhoto}
            alt={`${collegeName} Campus`}
            loading="lazy"
            decoding="async"
          />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="about-small-img"
            src={secondaryPhoto}
            alt="Students collaborating"
            loading="lazy"
            decoding="async"
          />

          <div className="about-badge">
            <strong
              style={
                locale === "bn"
                  ? { fontFamily: "'Hind Siliguri', 'DM Sans', sans-serif" }
                  : undefined
              }
            >
              {displayLegacyBadge}
            </strong>
            <small
              style={
                locale === "bn"
                  ? { letterSpacing: 0, textTransform: "none", fontSize: "11px" }
                  : undefined
              }
            >
              {badgeLabel}
            </small>
          </div>
        </div>

        {/* Right: Text Content */}
        <div className="about-text reveal-right">
          <div className="section-heading">
            <span className="eyebrow">
              <TextAnimate text={eyebrowText} type="fadeIn" delay={0.05} />
            </span>
            <h2 className="section-title">
              <TextAnimate text={titleText} type="shiftInUp" delay={0.14} />
            </h2>
            <div className="gold-line" />
          </div>

          <p className="text-[#7b8490] text-sm leading-[1.9] mb-5">{p1Text}</p>

          <p className="text-[#7b8490] text-sm leading-[1.9] mb-7">{p2Text}</p>

          <div className="grid grid-cols-2 gap-4 mb-9 about-points">
            {points.map((point, idx) => (
              <div key={idx} className="about-point">
                <span>✦</span>
                <span>{point}</span>
              </div>
            ))}
          </div>

          <Link href={ctaLink} className="btn btn-primary">
            {ctaText}
          </Link>
        </div>
      </div>
    </section>
  );
}
