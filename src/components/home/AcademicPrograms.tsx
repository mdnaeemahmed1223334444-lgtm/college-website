import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";

export default async function AcademicPrograms() {
  const [homepage, locale] = await Promise.all([
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const cfg = homepage.academicSection;
  const delayClasses = ["reveal-delay-1", "reveal-delay-2", "reveal-delay-3"];

  const programs = (cfg?.programs || []).map((p, idx) => ({
    title: locale === "bn" ? p.titleBn || p.titleEn : p.titleEn,
    icon: p.icon || "📘",
    description: locale === "bn" ? p.descriptionBn || p.descriptionEn : p.descriptionEn,
    href: p.href || "/academic/courses",
    delayClass: delayClasses[idx % delayClasses.length],
  }));

  const eyebrowText =
    locale === "bn"
      ? cfg?.eyebrowBn || "একাডেমিক উৎকর্ষতা"
      : cfg?.eyebrowEn || "Academic Excellence";

  const titleText =
    locale === "bn"
      ? cfg?.titleBn || "আমাদের একাডেমিক বিভাগসমূহ"
      : cfg?.titleEn || "Explore Our Academic Programs";

  const descriptionText =
    locale === "bn"
      ? cfg?.descriptionBn ||
        "উচ্চ মাধ্যমিক ও ডিগ্রি পর্যায়ের সমন্বিত পাঠ্যক্রম, যা শিক্ষার্থীদের সেরা বিশ্ববিদ্যালয়ে ভর্তি ও উজ্জ্বল কর্মজীবনের জন্য প্রস্তুত করে।"
      : cfg?.descriptionEn ||
        "Comprehensive higher secondary curricula designed to challenge, inspire, and prepare students for world-class university entrance.";

  const ctaLabel =
    locale === "bn"
      ? cfg?.ctaTextBn || "বিস্তারিত দেখুন ↗"
      : cfg?.ctaTextEn || "EXPLORE PROGRAM ↗";

  return (
    <section className="section academics" id="academics">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Heading */}
        <div className="section-heading">
          <span className="eyebrow">
            <TextAnimate text={eyebrowText} type="popIn" delay={0.05} />
          </span>
          <h2 className="section-title text-white">
            <TextAnimate text={titleText} type="shiftInUp" delay={0.12} />
          </h2>
          <p className="section-description text-[#aeb8c4] reveal">
            <TextAnimate text={descriptionText} type="fadeInUp" delay={0.18} />
          </p>
          <div className="gold-line" />
        </div>

        {/* Academic Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 academic-grid">
          {programs.map((prog, idx) => (
            <div key={`${prog.href}-${idx}`} className={`academic-card reveal ${prog.delayClass}`}>
              <div className="academic-icon">{prog.icon}</div>
              <h3>
                <TextAnimate text={prog.title} type="fadeIn" delay={0.08 + idx * 0.05} />
              </h3>
              <p>{prog.description}</p>
              <Link href={prog.href} className="explore-link">
                {ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
