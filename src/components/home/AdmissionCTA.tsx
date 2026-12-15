import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getBrandingSettings, getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, pick } from "@/lib/i18n/translations";

export default async function AdmissionCTA() {
  const [branding, homepage, locale] = await Promise.all([
    getBrandingSettings(),
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const ctaBg =
    homepage.admissionCtaImageUrl ||
    "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80";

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
          <TextAnimate
            text={pick(locale, "Your Future Starts Here", "আপনার উজ্জ্বল ভবিষ্যতের সূচনা এখান থেকেই")}
            type="popIn"
            delay={0.05}
          />
        </span>

        <h2>
          <TextAnimate
            text={pick(
              locale,
              "Take the First Step Towards Your Future",
              "সফল ভবিষ্যতের পথে প্রথম পদক্ষেপ নিন"
            )}
            type="calmInUp"
            delay={0.16}
          />
        </h2>

        <p>
          {locale === "bn"
            ? `প্রতিটি বড় যাত্রা শুরু হয় একটি সঠিক সিদ্ধান্তে। ${collegeName}-এ একাডেমিক উৎকর্ষতা, শিক্ষাবান্ধব পরিবেশ এবং অসীম সম্ভাবনার জগৎ আবিষ্কার করুন।`
            : `Every great journey begins with a single step. Discover the academic excellence, nurturing environment, and endless opportunities waiting for you at ${collegeName}.`}
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/admission/apply" className="btn btn-primary">
            {pick(locale, "APPLY FOR ADMISSION ↗", "ভর্তির জন্য আবেদন করুন ↗")}
          </Link>

          <Link href="/admission" className="btn btn-outline">
            {pick(locale, "ADMISSION GUIDELINES", "ভর্তি নির্দেশিকা")}
          </Link>
        </div>
      </div>
    </section>
  );
}
