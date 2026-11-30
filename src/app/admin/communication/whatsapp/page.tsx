import {
  getWhatsAppSettings,
  getWhatsAppTemplates,
  getWhatsAppBroadcastLogs,
} from "@/features/communication/whatsapp-service";
import { getBatches, getStudents } from "@/features/students/queries";
import { getBrandingSettings } from "@/features/website/queries";
import WhatsAppManager from "@/components/admin/communication/WhatsAppManager";

export const metadata = {
  title: "WhatsApp Broadcast & Notifications | Admin Portal",
  description: "Send WhatsApp broadcasts and configure automated RFID attendance alerts",
};

export default async function WhatsAppCommunicationPage() {
  const [settings, templates, batches, students, logs, branding] = await Promise.all([
    getWhatsAppSettings(),
    getWhatsAppTemplates(),
    getBatches(),
    getStudents(),
    getWhatsAppBroadcastLogs(),
    getBrandingSettings(),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <WhatsAppManager
        initialSettings={settings}
        templates={templates}
        batches={batches}
        students={students}
        logs={logs}
        collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      />
    </div>
  );
}
