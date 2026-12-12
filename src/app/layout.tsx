import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getBrandingSettings, getSeoSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#101f32" },
    { media: "(prefers-color-scheme: dark)", color: "#101f32" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const [branding, seo] = await Promise.all([
    getBrandingSettings(),
    getSeoSettings(),
  ]);

  const collegeName = branding.collegeName || "Hedayet Rashida Memorial Degree College";
  const shortName = branding.shortName || "HRMDC";
  const title =
    seo.metaTitle || `${collegeName} (${shortName}) — Excellence in Education`;
  const description =
    seo.metaDescription ||
    branding.motto ||
    "Hedayet Rashida Memorial Degree College (HRMDC) is a distinguished higher secondary and degree college committed to academic brilliance, moral virtues, and modern learning.";

  const icons: Metadata["icons"] = {};
  if (branding.faviconUrl) {
    icons.icon = branding.faviconUrl;
  } else if (branding.logoUrl) {
    icons.icon = branding.logoUrl;
  }

  return {
    title: {
      default: title,
      template: `%s | ${shortName ? `${collegeName} (${shortName})` : collegeName}`,
    },
    description,
    keywords: seo.keywords || undefined,
    icons: Object.keys(icons).length > 0 ? icons : undefined,
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: shortName ? `${shortName} Portal` : "Student Portal",
    },
    formatDetection: {
      telephone: true,
      email: true,
      address: false,
    },
    openGraph: {
      title,
      description,
      images: seo.ogImageUrl
        ? [{ url: seo.ogImageUrl }]
        : branding.logoUrl
        ? [{ url: branding.logoUrl }]
        : undefined,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  return (
    <html lang={locale}>
      <body>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
