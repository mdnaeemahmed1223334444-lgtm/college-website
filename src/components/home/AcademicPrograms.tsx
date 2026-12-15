import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getServerLocale } from "@/lib/i18n/server";
import { pick } from "@/lib/i18n/translations";

export default async function AcademicPrograms() {
  const locale = await getServerLocale();

  const programs =
    locale === "bn"
      ? [
          {
            title: "বিজ্ঞান বিভাগ",
            icon: "🔬",
            description:
              "পদার্থবিজ্ঞান, রসায়ন, জীববিজ্ঞান ও উচ্চতর গণিতে বিশ্লেষণধর্মী চিন্তা, বৈজ্ঞানিক অনুসন্ধান এবং আধুনিক ল্যাবরেটরি দক্ষতা গড়ে তুলুন।",
            href: "/academic/courses#science",
            delayClass: "reveal-delay-1",
          },
          {
            title: "ব্যবসায় শিক্ষা বিভাগ",
            icon: "📊",
            description:
              "হিসাববিজ্ঞান, ফিন্যান্স, ব্যবস্থাপনা ও আধুনিক অর্থনীতিতে দৃঢ় ভিত্তি তৈরি করে বাণিজ্য ও উদ্যোক্তা জগতে এগিয়ে থাকুন।",
            href: "/academic/courses#business-studies",
            delayClass: "reveal-delay-2",
          },
          {
            title: "মানবিক বিভাগ",
            icon: "🌍",
            description:
              "পৌরনীতি, ইতিহাস, ভাষা, দর্শন ও সমাজবিজ্ঞান অধ্যয়নের মাধ্যমে প্রগতিশীল চিন্তা ও বৈশ্বিক দৃষ্টিভঙ্গি বিকশিত করুন।",
            href: "/academic/courses#humanities",
            delayClass: "reveal-delay-3",
          },
        ]
      : [
          {
            title: "Science",
            icon: "🔬",
            description:
              "Develop analytical thinking, scientific inquiry, and laboratory research skills across Physics, Chemistry, Biology, and Higher Mathematics.",
            href: "/academic/courses#science",
            delayClass: "reveal-delay-1",
          },
          {
            title: "Business Studies",
            icon: "📊",
            description:
              "Build a strong foundation in Accounting, Finance, Management, and modern Economics to thrive in commerce and entrepreneurship.",
            href: "/academic/courses#business-studies",
            delayClass: "reveal-delay-2",
          },
          {
            title: "Humanities",
            icon: "🌍",
            description:
              "Explore civic systems, history, language, philosophy, and social sciences that shape progressive thought and global perspective.",
            href: "/academic/courses#humanities",
            delayClass: "reveal-delay-3",
          },
        ];

  return (
    <section className="section academics" id="academics">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Heading */}
        <div className="section-heading">
          <span className="eyebrow">
            <TextAnimate
              text={pick(locale, "Academic Excellence", "একাডেমিক উৎকর্ষতা")}
              type="popIn"
              delay={0.05}
            />
          </span>
          <h2 className="section-title text-white">
            <TextAnimate
              text={pick(locale, "Explore Our Academic Programs", "আমাদের একাডেমিক বিভাগসমূহ")}
              type="shiftInUp"
              delay={0.15}
            />
          </h2>
          <p className="section-description text-[#aeb8c4] reveal">
            {pick(
              locale,
              "Comprehensive higher secondary curricula designed to challenge, inspire, and prepare students for world-class university entrance.",
              "উচ্চ মাধ্যমিক ও ডিগ্রি পর্যায়ের সমন্বিত পাঠ্যক্রম, যা শিক্ষার্থীদের সেরা বিশ্ববিদ্যালয়ে ভর্তি ও উজ্জ্বল কর্মজীবনের জন্য প্রস্তুত করে।"
            )}
          </p>
          <div className="gold-line" />
        </div>

        {/* Academic Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 academic-grid">
          {programs.map((prog, idx) => (
            <div key={prog.href} className={`academic-card reveal ${prog.delayClass}`}>
              <div className="academic-icon">{prog.icon}</div>
              <h3>
                <TextAnimate text={prog.title} type="fadeInUp" delay={0.12 + idx * 0.08} />
              </h3>
              <p>{prog.description}</p>
              <Link href={prog.href} className="explore-link">
                {pick(locale, "EXPLORE PROGRAM ↗", "বিস্তারিত দেখুন ↗")}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
