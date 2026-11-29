import Link from "next/link";
import { getEmailTemplatesAction } from "@/features/communication/ai-actions";
import { getBrandingSettings } from "@/features/website/queries";
import EmailTemplateManager from "@/components/admin/communication/EmailTemplateManager";

export const metadata = {
  title: "Message Templates | Communication Center",
  description: "Manage pre-designed and custom communication message templates for college broadcasts",
};

export default async function MessageTemplatesPage() {
  const [templates, branding] = await Promise.all([
    getEmailTemplatesAction(),
    getBrandingSettings(),
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/admin/communication" className="hover:underline">Communication Center</Link>
            <span>&rsaquo;</span>
            <span className="font-medium text-gray-900">Message Templates</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Communication Message Templates</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Create, preview, and customize responsive email & circular templates for administrative announcements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/communication/email"
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
          >
            Compose Broadcast &rarr;
          </Link>
        </div>
      </div>

      <EmailTemplateManager
        initialTemplates={templates}
        collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
        logoUrl={branding.logoUrl || ""}
      />
    </div>
  );
}
