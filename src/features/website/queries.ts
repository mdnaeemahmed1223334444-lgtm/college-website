import "server-only";
import { mainPublic, mainAdmin } from "@/lib/supabase/main-server";
import { publicNav } from "@/config/navigation/public";
import type {
  BrandingSettings,
  AppearanceSettings,
  HomepageSettings,
  HomepageSectionsSettings,
  SeoSettings,
  FooterSettings,
  SocialLinksSettings,
  FeatureSettings,
  NavigationItemRecord,
  PageRecord,
  ScrollExpandHeroSettings,
} from "./types";

export const defaultBranding: BrandingSettings = {
  collegeName: "Hedayet Rashida Memorial Degree College",
  shortName: "HRMDC",
  motto: "Excellence in Education, Character, and Innovation",
  establishedYear: "1996",
  eiin: "108386",
  collegeCode: "DB-1043, NU-6633",
  logoUrl: "",
  faviconUrl: "",
};

export const defaultAppearance: AppearanceSettings = {
  primaryColor: "#1e40af",
  secondaryColor: "#0f766e",
  accentColor: "#f59e0b",
  fontFamily: "Inter, sans-serif",
  headerSticky: true,
  containerWidth: "max-w-7xl",
};

export const defaultHomepage: HomepageSettings = {
  heroTitle: "Empowering Future Leaders with Knowledge & Integrity",
  heroSubtitle:
    "A distinguished institution committed to academic brilliance, moral virtues, and modern technology-driven learning.",
  heroCtaText: "Online Admission",
  heroCtaLink: "/admission/apply",
  heroSecondaryText: "Explore Programs",
  heroSecondaryLink: "/academic/courses",
  bannerImageUrl: "",
  aboutMainImageUrl: "",
  aboutSecondaryImageUrl: "",
  admissionCtaImageUrl: "",
  noticeTickerSpeed: 25,
  noticeTickerText:
    "Admissions for HSC Academic Session 2026-2027 are now open! | Pre-board exam schedule published. | Annual sports meet begins next Monday.",
  introItems: [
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
  ],
  aboutSection: {
    eyebrowEn: "About Our Institution",
    eyebrowBn: "আমাদের প্রতিষ্ঠান সম্পর্কে",
    titleEn: "Shaping Tomorrow's Leaders Today",
    titleBn: "আগামীর দক্ষ নেতৃত্ব গড়ে তোলার প্রত্যয়ে",
    paragraph1En: "",
    paragraph1Bn: "",
    paragraph2En:
      "Through dedicated educators, modern multimedia classrooms, advanced science and computer labs, and a vibrant co-curricular culture, we guide students to become confident, responsible, and accomplished leaders of the nation.",
    paragraph2Bn:
      "নিবেদিতপ্রাণ শিক্ষকমণ্ডলী, আধুনিক মাল্টিমিডিয়া শ্রেণিকক্ষ, উন্নত বিজ্ঞান ও কম্পিউটার ল্যাব এবং সমৃদ্ধ সহশিক্ষা কার্যক্রমের মাধ্যমে আমরা শিক্ষার্থীদের আত্মবিশ্বাসী, দায়িত্বশীল ও সফল নাগরিক হিসেবে গড়ে তুলি।",
    badgeNumberEn: "",
    badgeNumberBn: "",
    badgeLabelEn: "Years of Legacy",
    badgeLabelBn: "বছরের ঐতিহ্য",
    pointsEn: [
      "Dedicated Faculty",
      "Modern Laboratories",
      "Student Development",
      "Academic Excellence",
    ],
    pointsBn: [
      "অভিজ্ঞ শিক্ষকমণ্ডলী",
      "আধুনিক গবেষণাগার",
      "শিক্ষার্থীর সার্বিক বিকাশ",
      "একাডেমিক উৎকর্ষতা",
    ],
    ctaTextEn: "DISCOVER OUR STORY ↗",
    ctaTextBn: "আমাদের সম্পর্কে আরও জানুন ↗",
    ctaLink: "/about/overview",
  },
  academicSection: {
    eyebrowEn: "Academic Excellence",
    eyebrowBn: "একাডেমিক উৎকর্ষতা",
    titleEn: "Explore Our Academic Programs",
    titleBn: "আমাদের একাডেমিক বিভাগসমূহ",
    descriptionEn:
      "Comprehensive higher secondary curricula designed to challenge, inspire, and prepare students for world-class university entrance.",
    descriptionBn:
      "উচ্চ মাধ্যমিক ও ডিগ্রি পর্যায়ের সমন্বিত পাঠ্যক্রম, যা শিক্ষার্থীদের সেরা বিশ্ববিদ্যালয়ে ভর্তি ও উজ্জ্বল কর্মজীবনের জন্য প্রস্তুত করে।",
    ctaTextEn: "EXPLORE PROGRAM ↗",
    ctaTextBn: "বিস্তারিত দেখুন ↗",
    programs: [
      {
        icon: "🔬",
        titleEn: "Science",
        titleBn: "বিজ্ঞান বিভাগ",
        descriptionEn:
          "Develop analytical thinking, scientific inquiry, and laboratory research skills across Physics, Chemistry, Biology, and Higher Mathematics.",
        descriptionBn:
          "পদার্থবিজ্ঞান, রসায়ন, জীববিজ্ঞান ও উচ্চতর গণিতে বিশ্লেষণধর্মী চিন্তা, বৈজ্ঞানিক অনুসন্ধান এবং আধুনিক ল্যাবরেটরি দক্ষতা গড়ে তুলুন।",
        href: "/academic/courses#science",
      },
      {
        icon: "📊",
        titleEn: "Business Studies",
        titleBn: "ব্যবসায় শিক্ষা বিভাগ",
        descriptionEn:
          "Build a strong foundation in Accounting, Finance, Management, and modern Economics to thrive in commerce and entrepreneurship.",
        descriptionBn:
          "হিসাববিজ্ঞান, ফিন্যান্স, ব্যবস্থাপনা ও আধুনিক অর্থনীতিতে দৃঢ় ভিত্তি তৈরি করে বাণিজ্য ও উদ্যোক্তা জগতে এগিয়ে থাকুন।",
        href: "/academic/courses#business-studies",
      },
      {
        icon: "🌍",
        titleEn: "Humanities",
        titleBn: "মানবিক বিভাগ",
        descriptionEn:
          "Explore civic systems, history, language, philosophy, and social sciences that shape progressive thought and global perspective.",
        descriptionBn:
          "পৌরনীতি, ইতিহাস, ভাষা, দর্শন ও সমাজবিজ্ঞান অধ্যয়নের মাধ্যমে প্রগতিশীল চিন্তা ও বৈশ্বিক দৃষ্টিভঙ্গি বিকশিত করুন।",
        href: "/academic/courses#humanities",
      },
    ],
  },
  statsItems: [
    { target: 28, suffix: "+", labelEn: "Years of Excellence", labelBn: "বছরের গৌরবময় ঐতিহ্য" },
    { target: 3000, suffix: "+", labelEn: "Enrolled Students", labelBn: "অধ্যয়নরত শিক্ষার্থী" },
    { target: 120, suffix: "+", labelEn: "Faculty Members", labelBn: "অভিজ্ঞ শিক্ষকমণ্ডলী" },
    { target: 98, suffix: "%", labelEn: "Board Success Rate", labelBn: "বোর্ড পরীক্ষায় পাসের হার" },
  ],
  noticesSection: {
    eyebrowEn: "Stay Informed",
    eyebrowBn: "সর্বশেষ আপডেট",
    titleEn: "Latest News & Announcements",
    titleBn: "সাম্প্রতিক নোটিশ ও ঘোষণা",
    descriptionEn: "Keep up with official circulars, examination routines, and academic notices.",
    descriptionBn: "সরকারি বিজ্ঞপ্তি, পরীক্ষার রুটিন এবং একাডেমিক নোটিশ সম্পর্কে সর্বদা অবগত থাকুন।",
    ctaTextEn: "VIEW ALL NOTICES ↗",
    ctaTextBn: "সকল নোটিশ দেখুন ↗",
  },
  gallerySection: {
    eyebrowEn: "",
    eyebrowBn: "",
    titleEn: "More Than Just a Classroom",
    titleBn: "শ্রেণিকক্ষের বাইরেও প্রাণবন্ত ক্যাম্পাস",
    descriptionEn:
      "A place where friendships grow, ideas flourish, and unforgettable memories are created every single day.",
    descriptionBn:
      "যেখানে বন্ধুত্ব গড়ে ওঠে, সৃজনশীল চিন্তার বিকাশ ঘটে এবং প্রতিদিন তৈরি হয় অবিস্মরণীয় স্মৃতি।",
    ctaTextEn: "EXPLORE FULL GALLERY ↗",
    ctaTextBn: "সম্পূর্ণ গ্যালারি দেখুন ↗",
  },
  admissionCtaSection: {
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
  },
};

export const defaultHomepageSections: HomepageSectionsSettings = {
  noticeTicker: true,
  heroSection: true,
  quickLinks: true,
  latestNews: true,
  galleryPreview: true,
  statistics: true,
  principalMessage: true,
};

export const defaultSeo: SeoSettings = {
  metaTitle: "Hedayet Rashida Memorial Degree College (HRMDC) — Leading Degree College",
  metaDescription:
    "Official portal of Hedayet Rashida Memorial Degree College (HRMDC). Offering Higher Secondary (HSC) and Degree programs in Science, Business Studies, and Humanities streams with experienced faculty and modern facilities.",
  keywords: "Hedayet Rashida Memorial Degree College, HRMDC, college, education, HSC, degree, science, business studies, commerce, humanities, admission, Dhaka, Khilgaon, Bangladesh",
  ogImageUrl: "",
  googleAnalyticsId: "",
};

export const defaultFooter: FooterSettings = {
  copyrightText: "© 2026 Hedayet Rashida Memorial Degree College (HRMDC). All rights reserved.",
  aboutText:
    "Hedayet Rashida Memorial Degree College (HRMDC) is a premier educational institution providing quality education and nurturing well-rounded graduates.",
  address: "তিলপাপাড়া,খিলগাঁও, ঢাকা",
  phone: "+880 1948872497",
  email: "hrmemorialcollege@gmail.com",
  emergencyHelpline: "+880 1948872497",
};

export const defaultSocialLinks: SocialLinksSettings = {
  facebook: "https://facebook.com/hrmdc",
  youtube: "https://youtube.com/@hrmdc",
  twitter: "https://twitter.com/hrmdc",
  linkedin: "https://linkedin.com/school/hrmdc",
  instagram: "https://instagram.com/hrmdc",
  whatsapp: "+8801948872497",
};

export const defaultFeatures: FeatureSettings = {
  onlineAdmission: true,
  studentPortal: true,
  teacherPortal: true,
  resultPublishing: true,
  careerPortal: false,
  noticeBoard: true,
  gallery: true,
  onlinePayment: false,
};

export const defaultScrollExpandHero: ScrollExpandHeroSettings = {
  enabled: true,
  heroImage: "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=2000&q=90",
  heroTitle: "Where Minds Meet Possibilities",
  heroSubtitle: "Building knowledge, character, and a brighter future through academic excellence and modern innovation.",
  scrollHint: "Scroll to explore",
  ctaText: "Discover Admission ↗",
  ctaLink: "/admission/apply",
  secondaryCtaText: "Explore Academics",
  secondaryCtaLink: "/academic/courses",
  startWidth: 42,
  startHeight: 58,
  startRadius: 24,
  endRadius: 0,
  mediaZoom: 1.35,
  scrollDistance: 1.2,
  holdDistance: 0.35,
  smoothing: 0.1,
  overlayScrim: 0.45,
};

export const defaultPages: Record<string, PageRecord> = {
  "about/overview": {
    id: "def-about-overview",
    slug: "about/overview",
    title: "College Overview",
    content: `
      <h2>Welcome to Hedayet Rashida Memorial Degree College (HRMDC)</h2>
      <p>Established with the vision of providing high-quality, inclusive education, Hedayet Rashida Memorial Degree College has grown into one of the region's leading higher secondary and degree institutions. Our campus offers world-class classrooms, science labs, a rich digital library, and vibrant extracurricular facilities.</p>
      <h3>Our Heritage & Growth</h3>
      <p>Founded in 1996, we have educated thousands of students who now serve across academia, healthcare, civil service, business, and technology across Bangladesh and abroad.</p>
      <h3>Academic Disciplines</h3>
      <p>We offer intermediate and degree programs across three academic streams: Science, Business Studies, and Humanities, guided by an exceptional faculty body dedicated to student mentorship.</p>
    `,
    status: "published",
    publish_at: null,
    seo_title: "About Us - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Learn about Hedayet Rashida Memorial Degree College (HRMDC) history, campus, and educational philosophy.",
  },
  "about/principals-message": {
    id: "def-about-principal",
    slug: "about/principals-message",
    title: "Principal's Message",
    content: `
      <h2>A Message from the Principal</h2>
      <p>Dear Students, Parents, and Well-Wishers,</p>
      <p>It is my distinct privilege to welcome you to Hedayet Rashida Memorial Degree College (HRMDC). In an era of rapid global transformation, education must go beyond rote textbook knowledge. Our primary mission is to cultivate critical thinking, intellectual curiosity, and high moral character in every student entrusted to our care.</p>
      <p>We foster a collaborative academic atmosphere where each learner is encouraged to pursue intellectual curiosity and personal excellence.</p>
      <p><strong>Principal</strong><br/>Hedayet Rashida Memorial Degree College (HRMDC)</p>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Principal's Message - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Read the welcoming message and academic vision from the Principal.",
  },
  "about/mission-vision": {
    id: "def-about-mission",
    slug: "about/mission-vision",
    title: "Mission & Vision",
    content: `
      <h2>Our Vision</h2>
      <p>To be a premier center of academic excellence that fosters creative thinking, ethical leadership, and responsible citizenship.</p>
      <h2>Our Mission</h2>
      <ul class="list-disc pl-5 space-y-2">
        <li>Provide rigorous, holistic education in Science, Business Studies, and Humanities.</li>
        <li>Cultivate analytical reasoning and innovative problem-solving abilities.</li>
        <li>Instill strong ethical values, discipline, and respect for societal welfare.</li>
        <li>Equip students with modern technological competencies for university and life.</li>
      </ul>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Mission & Vision - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Discover the core mission, vision, and core educational values of Hedayet Rashida Memorial Degree College.",
  },
  "about/history": {
    id: "def-about-history",
    slug: "about/history",
    title: "College History",
    content: `
      <h2>Our Journey Since 1996</h2>
      <p>Hedayet Rashida Memorial Degree College (HRMDC) was established in 1996 by visionary educationists who recognized the critical need for an institution offering disciplined, rigorous secondary and higher secondary education.</p>
      <p>Starting with dedicated faculty members in a modest setting, the college has steadily expanded its infrastructure to a modern campus with state-of-the-art laboratories and digital multimedia classrooms.</p>
    `,
    status: "published",
    publish_at: null,
    seo_title: "College History - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "The history and milestones of Hedayet Rashida Memorial Degree College (HRMDC) from 1996 to present day.",
  },
  "about/management-committee": {
    id: "def-about-committee",
    slug: "about/management-committee",
    title: "Management Committee",
    content: `
      <h2>Governing Body</h2>
      <p>The college operates under the governance of a distinguished Management Committee comprising renowned academics, legal experts, government representatives, and guardian delegates dedicated to institutional excellence.</p>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Management Committee - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Governing body and leadership committee members of the college.",
  },
  "academic/regulations": {
    id: "def-academic-regulations",
    slug: "academic/regulations",
    title: "Rules & Regulations",
    content: `
      <h2>Academic Code of Conduct</h2>
      <p>Students must adhere to the highest standards of personal integrity, discipline, and respect for college staff and peers.</p>
      <h3>Attendance Requirements</h3>
      <p>A minimum of 75% attendance in theory and practical sessions is strictly required to qualify for Board examinations.</p>
      <h3>Campus Discipline</h3>
      <ul class="list-disc pl-5 space-y-2">
        <li>ID cards must be worn visibly at all times within college premises.</li>
        <li>Strict adherence to the college dress code is mandatory.</li>
        <li>Use of mobile phones during classroom lectures and laboratory sessions is strictly prohibited.</li>
        <li>Zero tolerance policy for ragging, bullying, or vandalism.</li>
      </ul>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Rules & Regulations - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "College rules, student code of conduct, and attendance policies.",
  },
  "academic/dress-code": {
    id: "def-academic-dresscode",
    slug: "academic/dress-code",
    title: "Student Dress Code & Uniform",
    content: `
      <h2>Student Uniform Regulations</h2>
      <p>Wearing the prescribed college uniform promotes equality, pride, and discipline among students. All students must wear the designated uniform from their first day of classes.</p>
      <h3>Male Students</h3>
      <p>White full/half-sleeve formal shirt with college crest, navy blue trousers, black belt, and black formal shoes with white socks.</p>
      <h3>Female Students</h3>
      <p>White salwar-kameez with navy blue dupatta, or navy blue blazer/cardigan in winter. Black flat shoes with white socks.</p>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Uniform & Dress Code - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Official student dress code, uniform guidelines, and winter wear regulations.",
  },
  "academic/parent-guidelines": {
    id: "def-academic-parentguide",
    slug: "academic/parent-guidelines",
    title: "Guidelines for Parents & Guardians",
    content: `
      <h2>Parent-College Partnership</h2>
      <p>We believe that academic success is achieved through strong cooperation between guardians and the college administration.</p>
      <ul class="list-disc pl-5 space-y-2">
        <li>Monitor your ward's daily attendance and exam marks through the Student Portal.</li>
        <li>Attend all scheduled Parent-Teacher Meetings (PTMs) each term.</li>
        <li>Ensure that your child adheres to college timings and the uniform code.</li>
        <li>Contact the academic counselor or batch coordinator if your child requires academic support.</li>
      </ul>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Parent Guidelines - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Guidelines and recommendations for parents and guardians.",
  },
  "academic/co-curricular": {
    id: "def-academic-cocurricular",
    slug: "academic/co-curricular",
    title: "Co-Curricular Activities",
    content: `
      <h2>Clubs & Student Societies</h2>
      <p>Extracurricular engagement builds leadership, team spirit, and creative expression. Hedayet Rashida Memorial Degree College (HRMDC) hosts a vibrant variety of student clubs:</p>
      <ul class="list-disc pl-5 space-y-2">
        <li><strong>Science & Robotics Club:</strong> Annual science fair, coding hackathons, project exhibitions.</li>
        <li><strong>Debate & Public Speaking Society:</strong> Bangla & English parliamentary debate tournaments.</li>
        <li><strong>Cultural Club:</strong> Music, drama, recitation, and national day observances.</li>
        <li><strong>Sports Club:</strong> Football, cricket, badminton, and annual athletics meet.</li>
        <li><strong>Rover Scouts:</strong> Leadership training and community service.</li>
      </ul>
    `,
    status: "published",
    publish_at: null,
    seo_title: "Co-Curricular Activities - Hedayet Rashida Memorial Degree College (HRMDC)",
    seo_description: "Clubs, sports, debate, cultural societies, and scouting activities.",
  },
};

/** Fetch setting from DB with fallback */
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const supabase = mainPublic();
  if (!supabase) return fallback;

  try {
    const { data, error } = await supabase.from("site_settings").select("value").eq("key", key).maybeSingle();
    if (error || !data || !data.value) return fallback;
    return { ...fallback, ...(data.value as Partial<T>) };
  } catch {
    return fallback;
  }
}

export async function getBrandingSettings(): Promise<BrandingSettings> {
  return getSetting<BrandingSettings>("branding", defaultBranding);
}

export async function getAppearanceSettings(): Promise<AppearanceSettings> {
  return getSetting<AppearanceSettings>("appearance", defaultAppearance);
}

export async function getHomepageSettings(): Promise<HomepageSettings> {
  const raw = await getSetting<HomepageSettings>("homepage", defaultHomepage);
  return {
    ...defaultHomepage,
    ...raw,
    introItems:
      Array.isArray(raw.introItems) && raw.introItems.length > 0
        ? raw.introItems
        : defaultHomepage.introItems,
    aboutSection: {
      ...defaultHomepage.aboutSection!,
      ...(raw.aboutSection || {}),
      pointsEn:
        Array.isArray(raw.aboutSection?.pointsEn) && raw.aboutSection.pointsEn.length > 0
          ? raw.aboutSection.pointsEn
          : defaultHomepage.aboutSection!.pointsEn,
      pointsBn:
        Array.isArray(raw.aboutSection?.pointsBn) && raw.aboutSection.pointsBn.length > 0
          ? raw.aboutSection.pointsBn
          : defaultHomepage.aboutSection!.pointsBn,
    },
    academicSection: {
      ...defaultHomepage.academicSection!,
      ...(raw.academicSection || {}),
      programs:
        Array.isArray(raw.academicSection?.programs) && raw.academicSection.programs.length > 0
          ? raw.academicSection.programs
          : defaultHomepage.academicSection!.programs,
    },
    statsItems:
      Array.isArray(raw.statsItems) && raw.statsItems.length > 0
        ? raw.statsItems
        : defaultHomepage.statsItems,
    noticesSection: {
      ...defaultHomepage.noticesSection!,
      ...(raw.noticesSection || {}),
    },
    gallerySection: {
      ...defaultHomepage.gallerySection!,
      ...(raw.gallerySection || {}),
    },
    admissionCtaSection: {
      ...defaultHomepage.admissionCtaSection!,
      ...(raw.admissionCtaSection || {}),
    },
  };
}

export async function getHomepageSectionsSettings(): Promise<HomepageSectionsSettings> {
  return getSetting<HomepageSectionsSettings>("homepage_sections", defaultHomepageSections);
}

export async function getSeoSettings(): Promise<SeoSettings> {
  return getSetting<SeoSettings>("seo", defaultSeo);
}

export async function getFooterSettings(): Promise<FooterSettings> {
  return getSetting<FooterSettings>("footer", defaultFooter);
}

export async function getSocialLinksSettings(): Promise<SocialLinksSettings> {
  return getSetting<SocialLinksSettings>("social_links", defaultSocialLinks);
}

export async function getFeatureSettings(): Promise<FeatureSettings> {
  return getSetting<FeatureSettings>("features", defaultFeatures);
}

export async function getScrollExpandHeroSettings(): Promise<ScrollExpandHeroSettings> {
  return getSetting<ScrollExpandHeroSettings>("scroll_expand_hero", defaultScrollExpandHero);
}

/** Fetch all navigation items (with fallback to publicNav) */
export async function getNavigationItems(location: "header" | "footer" = "header"): Promise<NavigationItemRecord[]> {
  const supabase = mainPublic();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("navigation_items")
        .select("*")
        .eq("location", location)
        .order("position", { ascending: true });

      if (!error && data && data.length > 0) {
        return data as NavigationItemRecord[];
      }
    } catch {
      // fallback
    }
  }

  // Generate fallback items from publicNav
  return publicNav
    .filter((n) => !n.hidden)
    .map((item, index) => ({
      id: `nav-${index}`,
      parent_id: null,
      location,
      label: item.title,
      href: item.href,
      position: index,
      is_visible: true,
    }));
}

/** Fetch all pages from DB with fallback defaults */
export async function getAllPages(): Promise<PageRecord[]> {
  const supabase = mainAdmin() || mainPublic();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("pages")
        .select("*")
        .order("slug", { ascending: true });

      if (!error && data && data.length > 0) {
        return data as PageRecord[];
      }
    } catch {
      // fallback
    }
  }

  return Object.values(defaultPages);
}

/** Fetch a single page by slug (public view checks published status; admin gets draft too) */
export async function getPageBySlug(slug: string, allowDraft = false): Promise<PageRecord | null> {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  const supabase = allowDraft ? mainAdmin() : mainPublic();

  if (supabase) {
    try {
      let query = supabase.from("pages").select("*").eq("slug", cleanSlug);
      if (!allowDraft) {
        query = query.eq("status", "published");
      }
      const { data, error } = await query.maybeSingle();
      if (!error && data) {
        return data as PageRecord;
      }
    } catch {
      // fallback
    }
  }

  const fallback = defaultPages[cleanSlug];
  if (fallback) {
    if (!allowDraft && fallback.status !== "published") return null;
    return fallback;
  }

  return null;
}
