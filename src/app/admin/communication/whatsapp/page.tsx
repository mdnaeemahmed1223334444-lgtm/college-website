import {
  getWhatsAppSettings,
  getWhatsAppTemplates,
  getWhatsAppBroadcastLogs,
  getGuideTeacherAssignments,
  getWhatsAppSessionsRegistry,
} from "@/features/communication/whatsapp-service";
import { getBatches, getStudents } from "@/features/students/queries";
import { getTeacherProfiles } from "@/features/staff/queries";
import { getBrandingSettings } from "@/features/website/queries";
import WhatsAppManager from "@/components/admin/communication/WhatsAppManager";

export const metadata = {
  title: "WhatsApp Broadcast & Notifications | Admin Portal",
  description: "Send WhatsApp broadcasts, assign Guide Teachers, and configure automated RFID attendance alerts",
};

export default async function WhatsAppCommunicationPage() {
  const [
    settings,
    templates,
    batches,
    students,
    teachers,
    logs,
    branding,
    guideAssignments,
    sessionsRegistry,
  ] = await Promise.all([
    getWhatsAppSettings(),
    getWhatsAppTemplates(),
    getBatches(),
    getStudents(),
    getTeacherProfiles(),
    getWhatsAppBroadcastLogs(),
    getBrandingSettings(),
    getGuideTeacherAssignments(),
    getWhatsAppSessionsRegistry(),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <WhatsAppManager
        initialSettings={settings}
        templates={templates}
        batches={batches}
        students={students}
        teachers={teachers}
        initialGuideAssignments={guideAssignments}
        initialSessions={sessionsRegistry}
        logs={logs}
        collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      />
    </div>
  );
}
