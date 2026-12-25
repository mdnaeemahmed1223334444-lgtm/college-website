import TextAnimate from "@/components/ui/text-animate";
import { getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";

export default async function IntroStrip() {
  const [homepage, locale] = await Promise.all([
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const rawItems = homepage.introItems && homepage.introItems.length > 0
    ? homepage.introItems
    : [
        {
          titleEn: "Knowledge",
          titleBn: "জ্ঞান",
          subtitleEn: "Building a stronger tomorrow",
          subtitleBn: "একটি সমৃদ্ধ আগামীর ভিত্তি",
        },
        {
          titleEn: "Character",
          titleBn: "চরিত্র",
          subtitleEn: "Growing with integrity",
          subtitleBn: "সততা ও নৈতিকতায় বিকশিত",
        },
        {
          titleEn: "Excellence",
          titleBn: "উৎকর্ষতা",
          subtitleEn: "Inspiring lifelong learning",
          subtitleBn: "আজীবন শিক্ষার অনুপ্রেরণা",
        },
      ];

  const items = rawItems.map((it) => ({
    title: locale === "bn" ? it.titleBn || it.titleEn : it.titleEn,
    subtitle: locale === "bn" ? it.subtitleBn || it.subtitleEn : it.subtitleEn,
  }));

  return (
    <section className="intro-strip">
      <div className="max-w-7xl mx-auto px-4 intro-grid">
        {items.map((item, idx) => (
          <div key={idx} className="intro-item">
            <strong>
              <TextAnimate text={item.title} type="fadeIn" delay={idx * 0.08} />
            </strong>
            <span>{item.subtitle}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
