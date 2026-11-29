import { getEmailSettingsAction, getBroadcastLogsAction } from "@/features/communication/email-actions";
import { getEmailAiConfigAction, getEmailTemplatesAction } from "@/features/communication/ai-actions";
import { getBatches, getStudents } from "@/features/students/queries";
import { getBrandingSettings } from "@/features/website/queries";
import EmailManager from "@/components/admin/communication/EmailManager";
import Link from "next/link";

export const metadata = {
  title: "Email Broadcast & Sender | Admin Portal",
  description: "Send rich customized email broadcasts to students, teachers, and batches with recipient filtering",
};

export default async function ContentEmailBroadcastPage() {
  const [settings, aiConfig, templates, batches, students, logs, branding] = await Promise.all([
    getEmailSettingsAction(),
    getEmailAiConfigAction(),
    getEmailTemplatesAction(),
    getBatches(),
    getStudents(),
    getBroadcastLogsAction(),
    getBrandingSettings(),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-purple-200 bg-purple-50 p-3.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-purple-900">
          <span className="text-base">📢</span>
          <span>
            <strong>Navigation Update:</strong> Email Broadcast &amp; Sender has moved to{" "}
            <strong>Communication Center</strong>.
          </span>
        </div>
        <Link
          href="/admin/communication/email"
          className="rounded bg-purple-700 px-3 py-1 font-semibold text-white hover:bg-purple-800 transition shadow-xs"
        >
          Go to Communication Center &rarr;
        </Link>
      </div>

      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/admin/communication" className="hover:underline">Communication Center</Link>
        <span>&rsaquo;</span>
        <span className="font-medium text-gray-900">Email Broadcast & Sender</span>
      </div>

      <EmailManager
        initialSettings={settings}
        initialAiConfig={aiConfig}
        initialTemplates={templates}
        batches={batches}
        students={students}
        logs={logs}
        collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
        logoUrl={branding.logoUrl || ""}
      />
    </div>
  );
}
