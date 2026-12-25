import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getBrandingSettings, getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName } from "@/lib/i18n/translations";

export default async function AdmissionCTA() {
  const [branding, homepage, locale] = await Promise.all([
    getBrandingSettings(),
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const cfg = homepage.admissionCtaSection;
  const ctaBg =
    homepage.admissionCtaImageUrl ||
    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80";

  const eyebrowText =
    locale === "bn"
      ? cfg?.eyebrowBn || "আপনার উজ্জ্বল ভবিষ্যতের সূচনা এখান থেকেই"
      : cfg?.eyebrowEn || "Your Future Starts Here";

  const titleText =
    locale === "bn"
      ? cfg?.titleBn || "সফল ভবিষ্যতের পথে প্রথম পদক্ষেপ নিন"
      : cfg?.titleEn || "Take the First Step Towards Your Future";

  const descriptionText =
    (locale === "bn" ? cfg?.descriptionBn?.trim() : cfg?.descriptionEn?.trim()) ||
    (locale === "bn"
      ? `প্রতিটি বড় যাত্রা শুরু হয় একটি সঠিক সিদ্ধান্তে। ${collegeName}-এ একাডেমিক উৎকর্ষতা, শিক্ষাবান্ধব পরিবেশ এবং অসীম সম্ভাবনার জগৎ আবিষ্কার করুন।`
      : `Every great journey begins with a single step. Discover the academic excellence, nurturing environment, and endless opportunities waiting for you at ${collegeName}.`);

  const primaryText =
    locale === "bn"
      ? cfg?.primaryCtaTextBn || "ভর্তির জন্য আবেদন করুন ↗"
      : cfg?.primaryCtaTextEn || "APPLY FOR ADMISSION ↗";
  const primaryLink = cfg?.primaryCtaLink || "/admission/apply";

  const secondaryText =
    locale === "bn"
      ? cfg?.secondaryCtaTextBn || "ভর্তি নির্দেশিকা"
      : cfg?.secondaryCtaTextEn || "ADMISSION GUIDELINES";
  const secondaryLink = cfg?.secondaryCtaLink || "/admission";

  return (
    <section
      className="cta relative text-white"
      id="admission"
      style={{
        backgroundImage: `url('${ctaBg}')`,
      }}
    >
      <div className="cta-overlay" />

      <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
        <span className="eyebrow text-[#dfc89f]">
          <TextAnimate text={eyebrowText} type="popIn" delay={0.05} />
        </span>

        <h2>
          <TextAnimate text={titleText} type="calmInUp" delay={0.14} />
        </h2>

        <p>{descriptionText}</p>

        <div className="flex flex-wrap justify-center gap-4">
          <Link href={primaryLink} className="btn btn-primary">
            {primaryText}
          </Link>

          <Link href={secondaryLink} className="btn btn-outline">
            {secondaryText}
          </Link>
        </div>
      </div>
    </section>
  );
}
