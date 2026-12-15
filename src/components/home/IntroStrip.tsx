import TextAnimate from "@/components/ui/text-animate";
import { getServerLocale } from "@/lib/i18n/server";

export default async function IntroStrip() {
  const locale = await getServerLocale();
  const items =
    locale === "bn"
      ? [
          { title: "জ্ঞান", subtitle: "একটি সমৃদ্ধ আগামীর ভিত্তি" },
          { title: "চরিত্র", subtitle: "সততা ও নৈতিকতায় বিকশিত" },
          { title: "উৎকর্ষতা", subtitle: "আজীবন শিক্ষার অনুপ্রেরণা" },
        ]
      : [
          { title: "Knowledge", subtitle: "Building a stronger tomorrow" },
          { title: "Character", subtitle: "Growing with integrity" },
          { title: "Excellence", subtitle: "Inspiring lifelong learning" },
        ];

  return (
    <section className="intro-strip">
      <div className="max-w-7xl mx-auto px-4 intro-grid">
        {items.map((item, idx) => (
          <div key={idx} className="intro-item">
            <strong>
              <TextAnimate text={item.title} type="popIn" delay={idx * 0.1} />
            </strong>
            <span>{item.subtitle}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
