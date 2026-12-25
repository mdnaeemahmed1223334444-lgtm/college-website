export type ContentStatus = "draft" | "published" | "scheduled" | "archived";

export interface BrandingSettings {
  collegeName: string;
  shortName: string;
  motto: string;
  establishedYear: string;
  eiin: string;
  collegeCode: string;
  logoUrl: string;
  faviconUrl: string;
}

export interface AppearanceSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  headerSticky: boolean;
  containerWidth: string;
}

export interface HomepageIntroItem {
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
}

export interface HomepageAboutConfig {
  eyebrowEn: string;
  eyebrowBn: string;
  titleEn: string;
  titleBn: string;
  paragraph1En: string;
  paragraph1Bn: string;
  paragraph2En: string;
  paragraph2Bn: string;
  badgeNumberEn: string;
  badgeNumberBn: string;
  badgeLabelEn: string;
  badgeLabelBn: string;
  pointsEn: string[];
  pointsBn: string[];
  ctaTextEn: string;
  ctaTextBn: string;
  ctaLink: string;
}

export interface HomepageAcademicProgramItem {
  icon: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  href: string;
}

export interface HomepageAcademicConfig {
  eyebrowEn: string;
  eyebrowBn: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  ctaTextEn: string;
  ctaTextBn: string;
  programs: HomepageAcademicProgramItem[];
}

export interface HomepageStatItem {
  target: number;
  suffix: string;
  labelEn: string;
  labelBn: string;
}

export interface HomepageSimpleHeaderConfig {
  eyebrowEn: string;
  eyebrowBn: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  ctaTextEn: string;
  ctaTextBn: string;
}

export interface HomepageAdmissionCtaConfig {
  eyebrowEn: string;
  eyebrowBn: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  primaryCtaTextEn: string;
  primaryCtaTextBn: string;
  primaryCtaLink: string;
  secondaryCtaTextEn: string;
  secondaryCtaTextBn: string;
  secondaryCtaLink: string;
}

export interface HomepageSettings {
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroCtaLink: string;
  heroSecondaryText: string;
  heroSecondaryLink: string;
  bannerImageUrl: string;
  aboutMainImageUrl?: string;
  aboutSecondaryImageUrl?: string;
  admissionCtaImageUrl?: string;
  noticeTickerSpeed: number;
  noticeTickerText: string;
  introItems?: HomepageIntroItem[];
  aboutSection?: HomepageAboutConfig;
  academicSection?: HomepageAcademicConfig;
  statsItems?: HomepageStatItem[];
  noticesSection?: HomepageSimpleHeaderConfig;
  gallerySection?: HomepageSimpleHeaderConfig;
  admissionCtaSection?: HomepageAdmissionCtaConfig;
}

export interface HomepageSectionsSettings {
  noticeTicker: boolean;
  heroSection: boolean;
  quickLinks: boolean;
  latestNews: boolean;
  galleryPreview: boolean;
  statistics: boolean;
  principalMessage: boolean;
}

export interface SeoSettings {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogImageUrl: string;
  googleAnalyticsId: string;
}

export interface FooterSettings {
  copyrightText: string;
  aboutText: string;
  address: string;
  phone: string;
  email: string;
  emergencyHelpline: string;
}

export interface SocialLinksSettings {
  facebook: string;
  youtube: string;
  twitter: string;
  linkedin: string;
  instagram: string;
  whatsapp: string;
}

export interface FeatureSettings {
  onlineAdmission: boolean;
  studentPortal: boolean;
  teacherPortal: boolean;
  resultPublishing: boolean;
  careerPortal: boolean;
  noticeBoard: boolean;
  gallery: boolean;
  onlinePayment: boolean;
}

export interface NavigationItemRecord {
  id: string;
  parent_id: string | null;
  location: "header" | "footer";
  label: string;
  href: string;
  position: number;
  is_visible: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PageRecord {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: ContentStatus;
  publish_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ScrollExpandHeroSettings {
  enabled: boolean;
  heroImage: string;
  heroTitle: string;
  heroSubtitle: string;
  scrollHint: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  startWidth: number;
  startHeight: number;
  startRadius: number;
  endRadius: number;
  mediaZoom: number;
  scrollDistance: number;
  holdDistance: number;
  smoothing: number;
  overlayScrim: number;
}

export type ActionFeedback = {
  success?: boolean;
  error?: string;
  message?: string;
};
