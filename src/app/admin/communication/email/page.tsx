import { getEmailSettingsAction, getBroadcastLogsAction } from "@/features/communication/email-actions";
import { getEmailAiConfigAction, getEmailTemplatesAction } from "@/features/communication/ai-actions";
import { getBatches, getStudents } from "@/features/students/queries";
import { getBrandingSettings } from "@/features/website/queries";
import EmailManager from "@/components/admin/communication/EmailManager";

export const metadata = {
  title: "Brevo Email Control Center | Admin Portal",
  description: "Send rich customized email broadcasts to students, teachers, and batches with recipient filtering",
};

export default async function EmailCommunicationPage() {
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
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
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
