"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { updateHomepageAction } from "@/features/website/actions";
import type {
  HomepageSettings,
  HomepageIntroItem,
  HomepageAboutConfig,
  HomepageAcademicConfig,
  HomepageStatItem,
  HomepageSimpleHeaderConfig,
  HomepageAdmissionCtaConfig,
  ActionFeedback,
} from "@/features/website/types";
import { SubmitButton, FeedbackAlert } from "./FormControls";
import ImageUploadInput from "@/components/shared/ImageUploadInput";

const DEFAULT_INTRO: HomepageIntroItem[] = [
  { titleEn: "Knowledge", titleBn: "জ্ঞান", subtitleEn: "Building a stronger tomorrow", subtitleBn: "একটি সমৃদ্ধ আগামীর ভিত্তি" },
  { titleEn: "Character", titleBn: "চরিত্র", subtitleEn: "Growing with integrity", subtitleBn: "সততা ও নৈতিকতায় বিকশিত" },
  { titleEn: "Excellence", titleBn: "উৎকর্ষতা", subtitleEn: "Inspiring lifelong learning", subtitleBn: "আজীবন শিক্ষার অনুপ্রেরণা" },
];

const DEFAULT_STATS: HomepageStatItem[] = [
  { target: 28, suffix: "+", labelEn: "Years of Excellence", labelBn: "বছরের গৌরবময় ঐতিহ্য" },
  { target: 3000, suffix: "+", labelEn: "Enrolled Students", labelBn: "অধ্যয়নরত শিক্ষার্থী" },
  { target: 120, suffix: "+", labelEn: "Faculty Members", labelBn: "অভিজ্ঞ শিক্ষকমণ্ডলী" },
  { target: 98, suffix: "%", labelEn: "Board Success Rate", labelBn: "বোর্ড পরীক্ষায় পাসের হার" },
];

export default function HomepageForm({
  initialData,
  scrollExpandEnabled = true,
}: {
  initialData: HomepageSettings;
  scrollExpandEnabled?: boolean;
}) {
  const [state, formAction] = useActionState<ActionFeedback, FormData>(updateHomepageAction, {});
  const [scrollExpandState, setScrollExpandState] = useState<boolean>(scrollExpandEnabled);

  const [introItems, setIntroItems] = useState<HomepageIntroItem[]>(
    initialData.introItems && initialData.introItems.length > 0
      ? initialData.introItems
      : DEFAULT_INTRO
  );

  const [aboutSection, setAboutSection] = useState<HomepageAboutConfig>(
    initialData.aboutSection || {
      eyebrowEn: "About Our Institution",
      eyebrowBn: "আমাদের প্রতিষ্ঠান সম্পর্কে",
      titleEn: "Shaping Tomorrow's Leaders Today",
      titleBn: "আগামীর দক্ষ নেতৃত্ব গড়ে তোলার প্রত্যয়ে",
      paragraph1En: "",
      paragraph1Bn: "",
      paragraph2En: "",
      paragraph2Bn: "",
      badgeNumberEn: "",
      badgeNumberBn: "",
      badgeLabelEn: "Years of Legacy",
      badgeLabelBn: "বছরের ঐতিহ্য",
      pointsEn: ["Dedicated Faculty", "Modern Laboratories", "Student Development", "Academic Excellence"],
      pointsBn: ["অভিজ্ঞ শিক্ষকমণ্ডলী", "আধুনিক গবেষণাগার", "শিক্ষার্থীর সার্বিক বিকাশ", "একাডেমিক উৎকর্ষতা"],
      ctaTextEn: "DISCOVER OUR STORY ↗",
      ctaTextBn: "আমাদের সম্পর্কে আরও জানুন ↗",
      ctaLink: "/about/overview",
    }
  );

  const [academicSection, setAcademicSection] = useState<HomepageAcademicConfig>(
    initialData.academicSection || {
      eyebrowEn: "Academic Excellence",
      eyebrowBn: "একাডেমিক উৎকর্ষতা",
      titleEn: "Explore Our Academic Programs",
      titleBn: "আমাদের একাডেমিক বিভাগসমূহ",
      descriptionEn: "",
      descriptionBn: "",
      ctaTextEn: "EXPLORE PROGRAM ↗",
      ctaTextBn: "বিস্তারিত দেখুন ↗",
      programs: [],
    }
  );

  const [statsItems, setStatsItems] = useState<HomepageStatItem[]>(
    initialData.statsItems && initialData.statsItems.length > 0
      ? initialData.statsItems
      : DEFAULT_STATS
  );

  const [noticesSection, setNoticesSection] = useState<HomepageSimpleHeaderConfig>(
    initialData.noticesSection || {
      eyebrowEn: "Stay Informed",
      eyebrowBn: "সর্বশেষ আপডেট",
      titleEn: "Latest News & Announcements",
      titleBn: "সাম্প্রতিক নোটিশ ও ঘোষণা",
      descriptionEn: "",
      descriptionBn: "",
      ctaTextEn: "VIEW ALL NOTICES ↗",
      ctaTextBn: "সকল নোটিশ দেখুন ↗",
    }
  );

  const [gallerySection, setGallerySection] = useState<HomepageSimpleHeaderConfig>(
    initialData.gallerySection || {
      eyebrowEn: "",
      eyebrowBn: "",
      titleEn: "More Than Just a Classroom",
      titleBn: "শ্রেণিকক্ষের বাইরেও প্রাণবন্ত ক্যাম্পাস",
      descriptionEn: "",
      descriptionBn: "",
      ctaTextEn: "EXPLORE FULL GALLERY ↗",
      ctaTextBn: "সম্পূর্ণ গ্যালারি দেখুন ↗",
    }
  );

  const [admissionCtaSection, setAdmissionCtaSection] = useState<HomepageAdmissionCtaConfig>(
    initialData.admissionCtaSection || {
      eyebrowEn: "Your Future Starts Here",
      eyebrowBn: "আপনার উজ্জ্বল ভবিষ্যতের সূচনা এখান থেকেই",
      titleEn: "Take the First Step Towards Your Future",
      titleBn: "সফল ভবিষ্যতের পথে প্রথম পদক্ষেপ নিন",
      descriptionEn: "",
      descriptionBn: "",
      primaryCtaTextEn: "APPLY FOR ADMISSION ↗",
      primaryCtaTextBn: "ভর্তির জন্য আবেদন করুন ↗",
      primaryCtaLink: "/admission/apply",
      secondaryCtaTextEn: "ADMISSION GUIDELINES",
      secondaryCtaTextBn: "ভর্তি নির্দেশিকা",
      secondaryCtaLink: "/admission",
    }
  );

  const serializedSections = JSON.stringify({
    introItems,
    aboutSection,
    academicSection,
    statsItems,
    noticesSection,
    gallerySection,
    admissionCtaSection,
  });

  return (
    <form action={formAction} className="max-w-4xl space-y-6 rounded-xl border bg-white p-6 shadow-sm">
      <input type="hidden" name="homepageSectionsPayload" value={serializedSections} />
      <FeedbackAlert state={state} />

      {/* ── ScrollExpand Opening Animation Control ── */}
      <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xl">✨</span>
            <h3 className="text-sm font-bold text-indigo-950">
              ScrollExpand Animation Setting
            </h3>
          </div>
          <Link
            href="/admin/website/scroll-expand-hero"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
          >
            Edit hero photo, headline &amp; parameters &rarr;
          </Link>
        </div>
        <p className="text-xs text-indigo-700">
          Control whether the interactive full-screen cinematic scroll-expand animation runs on the homepage. Low-power devices automatically fall back to a smooth static hero.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              scrollExpandState
                ? "border-indigo-600 bg-white ring-2 ring-indigo-500/20 shadow-xs"
                : "border-gray-200 bg-white/60 hover:bg-white"
            }`}
          >
            <input
              type="radio"
              name="scrollExpandEnabled"
              value="true"
              checked={scrollExpandState}
              onChange={() => setScrollExpandState(true)}
              className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                <span>Enabled</span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Displays the scroll-driven expanding photograph on capable devices.
              </p>
            </div>
          </label>

          <label
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              !scrollExpandState
                ? "border-indigo-600 bg-white ring-2 ring-indigo-500/20 shadow-xs"
                : "border-gray-200 bg-white/60 hover:bg-white"
            }`}
          >
            <input
              type="radio"
              name="scrollExpandEnabled"
              value="false"
              checked={!scrollExpandState}
              onChange={() => setScrollExpandState(false)}
              className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                <span>Disabled</span>
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-700">
                  Standard Hero
                </span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Shows the direct standard homepage banner immediately.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* ── Section 1: Main Banner ── */}
      <details open className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-blue-900">1. Main Welcome Banner (Standard Hero &amp; Fallback Photo)</h3>
            <p className="text-xs text-blue-700 mt-0.5">
              Headline, welcome subtitle, primary/secondary buttons, and banner image.
            </p>
          </div>
          <span className="text-xs font-bold text-blue-700">Toggle</span>
        </summary>

        <div className="space-y-4 pt-2 border-t border-blue-200/70">
          <div>
            <label className="block text-sm font-semibold text-gray-800">
              Main Headline <span className="text-red-500">*</span>
            </label>
            <input
              name="heroTitle"
              defaultValue={initialData.heroTitle}
              required
              className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-800">Short Description</label>
            <textarea
              name="heroSubtitle"
              rows={2}
              defaultValue={initialData.heroSubtitle}
              className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-gray-800">Main Button Text</label>
              <input
                name="heroCtaText"
                defaultValue={initialData.heroCtaText}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Main Button Link</label>
              <input
                name="heroCtaLink"
                defaultValue={initialData.heroCtaLink}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Second Button Text</label>
              <input
                name="heroSecondaryText"
                defaultValue={initialData.heroSecondaryText}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Second Button Link</label>
              <input
                name="heroSecondaryLink"
                defaultValue={initialData.heroSecondaryLink}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <ImageUploadInput
            name="bannerImageUrl"
            label="Hero Banner Background Photo"
            defaultValue={initialData.bannerImageUrl || ""}
            folder="homepage"
            helperText="Wide landscape campus photo used for the Standard Hero and ScrollExpand fallback."
          />
        </div>
      </details>

      {/* ── Section 2: Gold Intro Strip (3 Pillars) ── */}
      <details className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-amber-950">2. Gold Intro Strip (Knowledge • Character • Excellence)</h3>
            <p className="text-xs text-amber-800 mt-0.5">Edit the 3 highlight columns right under the hero banner in English &amp; বাংলা.</p>
          </div>
          <span className="text-xs font-bold text-amber-800">Expand ▾</span>
        </summary>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-amber-200/70">
          {introItems.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-amber-200 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-amber-900">Column #{idx + 1}</div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Title (English)</label>
                <input
                  value={item.titleEn}
                  onChange={(e) =>
                    setIntroItems((prev) => prev.map((it, i) => (i === idx ? { ...it, titleEn: e.target.value } : it)))
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Title (বাংলা)</label>
                <input
                  value={item.titleBn}
                  onChange={(e) =>
                    setIntroItems((prev) => prev.map((it, i) => (i === idx ? { ...it, titleBn: e.target.value } : it)))
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Subtitle (English)</label>
                <input
                  value={item.subtitleEn}
                  onChange={(e) =>
                    setIntroItems((prev) => prev.map((it, i) => (i === idx ? { ...it, subtitleEn: e.target.value } : it)))
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Subtitle (বাংলা)</label>
                <input
                  value={item.subtitleBn}
                  onChange={(e) =>
                    setIntroItems((prev) => prev.map((it, i) => (i === idx ? { ...it, subtitleBn: e.target.value } : it)))
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* ── Section 3: About Section (Text + Legacy Badge + Points + Photos) ── */}
      <details open className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-emerald-950">3. About Our Institution (Text, ৩০+ বছরের ঐতিহ্য &amp; Photos)</h3>
            <p className="text-xs text-emerald-800 mt-0.5">
              Edit headings, descriptions, 4 check points, floating years badge, and campus photos.
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-800">Toggle</span>
        </summary>

        <div className="space-y-4 pt-3 border-t border-emerald-200/70">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-white p-3 border border-emerald-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700">Floating Badge Number (EN, blank = auto from Est. Year)</label>
              <input
                value={aboutSection.badgeNumberEn}
                placeholder="e.g. 30+ (leave blank for auto)"
                onChange={(e) => setAboutSection((p) => ({ ...p, badgeNumberEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700">Floating Badge Number (বাংলা, খালি = অটো)</label>
              <input
                value={aboutSection.badgeNumberBn}
                placeholder="যেমন: ৩০+ (খালি রাখলে অটো দেখাবে)"
                onChange={(e) => setAboutSection((p) => ({ ...p, badgeNumberBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700">Badge Label (English)</label>
              <input
                value={aboutSection.badgeLabelEn}
                onChange={(e) => setAboutSection((p) => ({ ...p, badgeLabelEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700">Badge Label (বাংলা)</label>
              <input
                value={aboutSection.badgeLabelBn}
                onChange={(e) => setAboutSection((p) => ({ ...p, badgeLabelBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-800">Eyebrow (English)</label>
              <input
                value={aboutSection.eyebrowEn}
                onChange={(e) => setAboutSection((p) => ({ ...p, eyebrowEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Eyebrow (বাংলা)</label>
              <input
                value={aboutSection.eyebrowBn}
                onChange={(e) => setAboutSection((p) => ({ ...p, eyebrowBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Section Title (English)</label>
              <input
                value={aboutSection.titleEn}
                onChange={(e) => setAboutSection((p) => ({ ...p, titleEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Section Title (বাংলা)</label>
              <input
                value={aboutSection.titleBn}
                onChange={(e) => setAboutSection((p) => ({ ...p, titleBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-800">First Paragraph (English, blank = default)</label>
              <textarea
                rows={3}
                value={aboutSection.paragraph1En}
                placeholder="Leave blank to use default institution intro..."
                onChange={(e) => setAboutSection((p) => ({ ...p, paragraph1En: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">First Paragraph (বাংলা, খালি = ডিফল্ট)</label>
              <textarea
                rows={3}
                value={aboutSection.paragraph1Bn}
                placeholder="খালি রাখলে ডিফল্ট বাংলা অনুচ্ছেদ দেখাবে..."
                onChange={(e) => setAboutSection((p) => ({ ...p, paragraph1Bn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Second Paragraph (English)</label>
              <textarea
                rows={3}
                value={aboutSection.paragraph2En}
                onChange={(e) => setAboutSection((p) => ({ ...p, paragraph2En: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Second Paragraph (বাংলা)</label>
              <textarea
                rows={3}
                value={aboutSection.paragraph2Bn}
                onChange={(e) => setAboutSection((p) => ({ ...p, paragraph2Bn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-white p-3 border border-emerald-100">
            <div>
              <label className="block text-xs font-semibold text-gray-800">4 Highlight Points (English, 1 per line)</label>
              <textarea
                rows={4}
                value={aboutSection.pointsEn.join("\n")}
                onChange={(e) =>
                  setAboutSection((p) => ({ ...p, pointsEn: e.target.value.split(/\r?\n/) }))
                }
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">4 Highlight Points (বাংলা, প্রতি লাইনে ১টি)</label>
              <textarea
                rows={4}
                value={aboutSection.pointsBn.join("\n")}
                onChange={(e) =>
                  setAboutSection((p) => ({ ...p, pointsBn: e.target.value.split(/\r?\n/) }))
                }
                className="mt-1 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-800">Button Text (EN)</label>
              <input
                value={aboutSection.ctaTextEn}
                onChange={(e) => setAboutSection((p) => ({ ...p, ctaTextEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Button Text (বাংলা)</label>
              <input
                value={aboutSection.ctaTextBn}
                onChange={(e) => setAboutSection((p) => ({ ...p, ctaTextBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Button Link</label>
              <input
                value={aboutSection.ctaLink}
                onChange={(e) => setAboutSection((p) => ({ ...p, ctaLink: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-emerald-200/70">
            <ImageUploadInput
              name="aboutMainImageUrl"
              label="Main College Campus Photo"
              defaultValue={initialData.aboutMainImageUrl || ""}
              folder="homepage"
              helperText="Large photo displayed on the left side of the About section."
            />
            <ImageUploadInput
              name="aboutSecondaryImageUrl"
              label="Secondary Student / Activity Photo"
              defaultValue={initialData.aboutSecondaryImageUrl || ""}
              folder="homepage"
              helperText="Smaller overlapping photo in the About section."
            />
          </div>
        </div>
      </details>

      {/* ── Section 4: Academic Programs Section & Cards ── */}
      <details className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">4. Academic Programs (একাডেমিক বিভাগসমূহ &amp; 3 Cards)</h3>
            <p className="text-xs text-slate-600 mt-0.5">Edit the Science, Business Studies, and Humanities cards on the homepage.</p>
          </div>
          <span className="text-xs font-bold text-slate-700">Expand ▾</span>
        </summary>

        <div className="space-y-4 pt-3 border-t border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-800">Eyebrow (EN)</label>
              <input
                value={academicSection.eyebrowEn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, eyebrowEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Eyebrow (বাংলা)</label>
              <input
                value={academicSection.eyebrowBn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, eyebrowBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Title (EN)</label>
              <input
                value={academicSection.titleEn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, titleEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Title (বাংলা)</label>
              <input
                value={academicSection.titleBn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, titleBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Description (EN)</label>
              <textarea
                rows={2}
                value={academicSection.descriptionEn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Description (বাংলা)</label>
              <textarea
                rows={2}
                value={academicSection.descriptionBn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Card Link Text (EN)</label>
              <input
                value={academicSection.ctaTextEn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, ctaTextEn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-800">Card Link Text (বাংলা)</label>
              <input
                value={academicSection.ctaTextBn}
                onChange={(e) => setAcademicSection((p) => ({ ...p, ctaTextBn: e.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3">
            {academicSection.programs.map((prog, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">Department Card #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-semibold text-gray-600">Icon:</label>
                    <input
                      value={prog.icon}
                      onChange={(e) =>
                        setAcademicSection((p) => ({
                          ...p,
                          programs: p.programs.map((item, i) => (i === idx ? { ...item, icon: e.target.value } : item)),
                        }))
                      }
                      className="w-16 rounded border border-gray-300 px-2 py-1 text-center text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={prog.titleEn}
                    placeholder="Title (EN)"
                    onChange={(e) =>
                      setAcademicSection((p) => ({
                        ...p,
                        programs: p.programs.map((item, i) => (i === idx ? { ...item, titleEn: e.target.value } : item)),
                      }))
                    }
                    className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={prog.titleBn}
                    placeholder="Title (বাংলা)"
                    onChange={(e) =>
                      setAcademicSection((p) => ({
                        ...p,
                        programs: p.programs.map((item, i) => (i === idx ? { ...item, titleBn: e.target.value } : item)),
                      }))
                    }
                    className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={prog.href}
                    placeholder="Link URL"
                    onChange={(e) =>
                      setAcademicSection((p) => ({
                        ...p,
                        programs: p.programs.map((item, i) => (i === idx ? { ...item, href: e.target.value } : item)),
                      }))
                    }
                    className="rounded border border-gray-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <textarea
                    rows={2}
                    value={prog.descriptionEn}
                    placeholder="Description (EN)"
                    onChange={(e) =>
                      setAcademicSection((p) => ({
                        ...p,
                        programs: p.programs.map((item, i) => (i === idx ? { ...item, descriptionEn: e.target.value } : item)),
                      }))
                    }
                    className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={prog.descriptionBn}
                    placeholder="Description (বাংলা)"
                    onChange={(e) =>
                      setAcademicSection((p) => ({
                        ...p,
                        programs: p.programs.map((item, i) => (i === idx ? { ...item, descriptionBn: e.target.value } : item)),
                      }))
                    }
                    className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* ── Section 5: Statistics Counter (28+, 3000+, 120+, 98%) ── */}
      <details className="rounded-lg border border-purple-200 bg-purple-50/50 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-purple-950">5. Statistics Counter (২৮+, ৩,০০০+, ১২০+, ৯৮%)</h3>
            <p className="text-xs text-purple-800 mt-0.5">Edit the 4 homepage counter numbers, suffixes, and English/Bangla labels.</p>
          </div>
          <span className="text-xs font-bold text-purple-800">Expand ▾</span>
        </summary>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-purple-200/70">
          {statsItems.map((st, idx) => (
            <div key={idx} className="rounded-lg border border-purple-200 bg-white p-3 space-y-2">
              <div className="text-xs font-bold text-purple-950">Stat Box #{idx + 1}</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700">Number</label>
                  <input
                    type="number"
                    min={0}
                    value={st.target}
                    onChange={(e) =>
                      setStatsItems((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, target: Number(e.target.value || 0) } : item))
                      )
                    }
                    className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700">Suffix (+ / %)</label>
                  <input
                    value={st.suffix}
                    onChange={(e) =>
                      setStatsItems((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, suffix: e.target.value } : item))
                      )
                    }
                    className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Label (English)</label>
                <input
                  value={st.labelEn}
                  onChange={(e) =>
                    setStatsItems((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, labelEn: e.target.value } : item))
                    )
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-700">Label (বাংলা)</label>
                <input
                  value={st.labelBn}
                  onChange={(e) =>
                    setStatsItems((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, labelBn: e.target.value } : item))
                    )
                  }
                  className="mt-0.5 w-full rounded border border-gray-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* ── Section 6: Notices & Campus Gallery Headings ── */}
      <details className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-sky-950">6. Notices &amp; Campus Life Gallery Sections</h3>
            <p className="text-xs text-sky-800 mt-0.5">Edit section headings and jump directly to manage Notice items &amp; Gallery photos.</p>
          </div>
          <span className="text-xs font-bold text-sky-800">Expand ▾</span>
        </summary>

        <div className="space-y-5 pt-3 border-t border-sky-200/70">
          {/* Notices Heading */}
          <div className="rounded-lg border border-sky-200 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-sky-950">Latest News &amp; Announcements Heading</h4>
              <Link href="/admin/content/notices" className="text-[11px] font-bold text-blue-700 hover:underline">
                Manage Published Notices &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                value={noticesSection.eyebrowEn}
                placeholder="Eyebrow (EN)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, eyebrowEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.eyebrowBn}
                placeholder="Eyebrow (বাংলা)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, eyebrowBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.titleEn}
                placeholder="Title (EN)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, titleEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.titleBn}
                placeholder="Title (বাংলা)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, titleBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.descriptionEn}
                placeholder="Description (EN)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.descriptionBn}
                placeholder="Description (বাংলা)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.ctaTextEn}
                placeholder="Button Text (EN)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, ctaTextEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={noticesSection.ctaTextBn}
                placeholder="Button Text (বাংলা)"
                onChange={(e) => setNoticesSection((p) => ({ ...p, ctaTextBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Campus Gallery Heading */}
          <div className="rounded-lg border border-sky-200 bg-white p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-sky-950">Campus Life &amp; Gallery Heading</h4>
              <Link href="/admin/content/gallery" className="text-[11px] font-bold text-blue-700 hover:underline">
                Upload / Edit Gallery Photos &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                value={gallerySection.eyebrowEn}
                placeholder="Eyebrow (EN, blank = auto college name)"
                onChange={(e) => setGallerySection((p) => ({ ...p, eyebrowEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.eyebrowBn}
                placeholder="Eyebrow (বাংলা, খালি = অটো কলেজ নাম)"
                onChange={(e) => setGallerySection((p) => ({ ...p, eyebrowBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.titleEn}
                placeholder="Title (EN)"
                onChange={(e) => setGallerySection((p) => ({ ...p, titleEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.titleBn}
                placeholder="Title (বাংলা)"
                onChange={(e) => setGallerySection((p) => ({ ...p, titleBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.descriptionEn}
                placeholder="Description (EN)"
                onChange={(e) => setGallerySection((p) => ({ ...p, descriptionEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.descriptionBn}
                placeholder="Description (বাংলা)"
                onChange={(e) => setGallerySection((p) => ({ ...p, descriptionBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.ctaTextEn}
                placeholder="Button Text (EN)"
                onChange={(e) => setGallerySection((p) => ({ ...p, ctaTextEn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
              <input
                value={gallerySection.ctaTextBn}
                placeholder="Button Text (বাংলা)"
                onChange={(e) => setGallerySection((p) => ({ ...p, ctaTextBn: e.target.value }))}
                className="rounded border border-gray-300 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>
      </details>

      {/* ── Section 7: Admission Call to Action Text & Photo ── */}
      <details className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-indigo-950">7. Admission Call-To-Action Banner</h3>
            <p className="text-xs text-indigo-700 mt-0.5">Edit the bottom admission banner headline, text, buttons, and background photo.</p>
          </div>
          <span className="text-xs font-bold text-indigo-700">Expand ▾</span>
        </summary>

        <div className="space-y-4 pt-3 border-t border-indigo-200/70">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={admissionCtaSection.eyebrowEn}
              placeholder="Eyebrow (EN)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, eyebrowEn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.eyebrowBn}
              placeholder="Eyebrow (বাংলা)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, eyebrowBn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.titleEn}
              placeholder="Title (EN)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, titleEn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.titleBn}
              placeholder="Title (বাংলা)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, titleBn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={admissionCtaSection.descriptionEn}
              placeholder="Description (EN, blank = auto college name)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, descriptionEn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={admissionCtaSection.descriptionBn}
              placeholder="Description (বাংলা, খালি = অটো কলেজ নাম)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, descriptionBn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.primaryCtaTextEn}
              placeholder="Primary Button (EN)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, primaryCtaTextEn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.primaryCtaTextBn}
              placeholder="Primary Button (বাংলা)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, primaryCtaTextBn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.primaryCtaLink}
              placeholder="Primary Link"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, primaryCtaLink: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-mono"
            />
            <input
              value={admissionCtaSection.secondaryCtaLink}
              placeholder="Secondary Link"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, secondaryCtaLink: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-mono"
            />
            <input
              value={admissionCtaSection.secondaryCtaTextEn}
              placeholder="Secondary Button (EN)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, secondaryCtaTextEn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              value={admissionCtaSection.secondaryCtaTextBn}
              placeholder="Secondary Button (বাংলা)"
              onChange={(e) => setAdmissionCtaSection((p) => ({ ...p, secondaryCtaTextBn: e.target.value }))}
              className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <ImageUploadInput
            name="admissionCtaImageUrl"
            label="Admission Banner Background Image"
            defaultValue={initialData.admissionCtaImageUrl || ""}
            folder="homepage"
            helperText="Wide landscape photo for the admission invitation banner."
          />
        </div>
      </details>

      {/* ── Section 8: Announcement Ticker ── */}
      <details className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 space-y-4">
        <summary className="cursor-pointer list-none flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-amber-900">8. Scrolling Announcement Strip</h3>
            <p className="text-xs text-amber-700 mt-0.5">
              Urgent messages separated by a | (pipe) character.
            </p>
          </div>
          <span className="text-xs font-bold text-amber-800">Expand ▾</span>
        </summary>

        <div className="space-y-4 pt-3 border-t border-amber-200/70">
          <div>
            <label className="block text-sm font-semibold text-gray-800">Announcement Messages</label>
            <textarea
              name="noticeTickerText"
              rows={3}
              defaultValue={initialData.noticeTickerText}
              className="mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-800">Scrolling Speed (seconds)</label>
            <div className="mt-1 flex items-center gap-3">
              <input
                name="noticeTickerSpeed"
                type="number"
                min={10}
                max={60}
                defaultValue={initialData.noticeTickerSpeed || 25}
                className="w-24 rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
              <span className="text-xs text-gray-500">seconds</span>
            </div>
          </div>
        </div>
      </details>

      <div className="flex items-center justify-between pt-2 border-t">
        <Link
          href="/admin/website/homepage-sections"
          className="text-xs font-semibold text-blue-700 hover:underline"
        >
          Turn homepage sections ON / OFF &rarr;
        </Link>
        <SubmitButton label="💾 Save All Homepage Settings" />
      </div>
    </form>
  );
}
