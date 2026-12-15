import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getHomepageSettings, getBrandingSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, pick } from "@/lib/i18n/translations";

export default async function HeroSection() {
  const [homepage, branding, locale] = await Promise.all([
    getHomepageSettings(),
    getBrandingSettings(),
    getServerLocale(),
  ]);

  const collegeName = localizeCollegeName(locale, branding.collegeName);

  const backgroundUrl =
    homepage.bannerImageUrl ||
    "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=2000&q=90";

  return (
    <section className="hero" id="home">
      {/* Zooming background image */}
      <div
        className="hero-bg"
        style={{ backgroundImage: `url(${backgroundUrl})` }}
      />

      {/* Navy gradient overlay */}
      <div className="hero-overlay" />

      {/* Hero content */}
      <div className="max-w-7xl mx-auto px-4 w-full">
        <div className="hero-content">
          <div className="eyebrow text-[#dfc89f] tracking-[4px] font-bold text-[11px] mb-6">
            <TextAnimate
              text={pick(locale, `WELCOME TO ${collegeName.toUpperCase()}`, `${collegeName}-এ স্বাগতম`)}
              type="popIn"
              immediate
              delay={0.05}
            />
          </div>

          <h1 className="font-serif text-[clamp(42px,6.5vw,78px)] font-normal leading-[1.08] mb-6 text-white">
            {locale === "bn" ? (
              <>
                <TextAnimate text="যেখানে মেধা ও" type="calmInUp" immediate delay={0.12} />
                <br />
                <span className="text-[#dfc89f]">
                  <TextAnimate text="সম্ভাবনার" type="calmInUp" immediate delay={0.28} />
                </span>{" "}
                <TextAnimate text="মিলন ঘটে।" type="calmInUp" immediate delay={0.38} />
              </>
            ) : (
              <>
                <TextAnimate text="Where Minds" type="calmInUp" immediate delay={0.12} />
                <br />
                <TextAnimate text="Meet" type="calmInUp" immediate delay={0.28} />{" "}
                <span className="text-[#dfc89f] italic">
                  <TextAnimate text="Possibilities." type="calmInUp" immediate delay={0.38} />
                </span>
              </>
            )}
          </h1>

          <p className="text-[#d5d8dc] text-sm sm:text-base leading-[1.9] max-w-[540px] mb-9">
            {locale === "bn"
              ? "শিক্ষা কেবল জ্ঞানার্জন নয়; এটি নিজের সম্ভাবনা আবিষ্কার, চরিত্র গঠন এবং একটি উজ্জ্বল ভবিষ্যতের প্রস্তুতি।"
              : homepage.heroSubtitle ||
                "Education is more than acquiring knowledge. It is about discovering potential, developing character, and preparing for a meaningful future."}
          </p>

          <div className="flex flex-wrap gap-4 hero-buttons">
            <Link
              href={homepage.heroCtaLink || "/admission/apply"}
              className="btn btn-primary"
            >
              {locale === "bn" ? "ভর্তি তথ্য দেখুন ↗" : homepage.heroCtaText || "DISCOVER ADMISSION ↗"}
            </Link>

            <Link
              href={homepage.heroSecondaryLink || "/academic/courses"}
              className="btn btn-outline"
            >
              {locale === "bn" ? "একাডেমিক কার্যক্রম" : homepage.heroSecondaryText || "EXPLORE ACADEMICS"}
            </Link>
          </div>
        </div>
      </div>

      {/* Scroll indicator with animated vertical line */}
      <div className="hero-scroll">{pick(locale, "Scroll to explore", "নিচে স্ক্রোল করুন")}</div>
    </section>
  );
}
