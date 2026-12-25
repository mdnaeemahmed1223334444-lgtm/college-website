import ScrollExpandHero from "@/components/home/ScrollExpandHero";
import IntroStrip from "@/components/home/IntroStrip";
import AboutSection from "@/components/home/AboutSection";
import AcademicPrograms from "@/components/home/AcademicPrograms";
import StatsCounter from "@/components/home/StatsCounter";
import HomeNotices from "@/components/home/HomeNotices";
import CampusGallery from "@/components/home/CampusGallery";
import AdmissionCTA from "@/components/home/AdmissionCTA";
import {
  getHomepageSectionsSettings,
  getHomepageSettings,
} from "@/features/website/queries";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const [homepage, sections] = await Promise.all([
    getHomepageSettings(),
    getHomepageSectionsSettings(),
  ]);

  return (
    <div>
      {/* 1. ScrollExpand Opening Hero Experience */}
      {sections.heroSection !== false && <ScrollExpandHero />}

      {/* 2. Intro Strip with Values */}
      <IntroStrip />

      {/* 3. About Section with Overlapping Photos & Floating Badge */}
      <AboutSection />

      {/* 4. Academic Programs in Deep Navy with Shimmer & Icon Animations */}
      <AcademicPrograms />

      {/* 5. Statistics Counter with Eased Count-Up on Scroll */}
      {sections.statistics !== false && <StatsCounter items={homepage.statsItems} />}

      {/* 6. Notices & Announcements with Rotating Date Blocks */}
      {sections.latestNews !== false && <HomeNotices />}

      {/* 7. Campus Photo Gallery with Randomized Photos & Hover Animations */}
      {sections.galleryPreview !== false && <CampusGallery />}

      {/* 8. Call To Action for Admission */}
      <AdmissionCTA />
    </div>
  );
}
