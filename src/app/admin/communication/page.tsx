import Link from "next/link";
import { getEmailSettingsAction } from "@/features/communication/email-actions";

export const metadata = {
  title: "Communication Center | Admin Portal",
  description: "Campus email broadcasts, SMS notifications, message templates, delivery reports, and announcement channels",
};

export default async function CommunicationOverviewPage() {
  const emailSettings = await getEmailSettingsAction();

  const coreModules = [
    {
      title: "Email Broadcast & Sender",
      href: "/admin/communication/email",
      desc: `Compose and dispatch branded email broadcasts with rich HTML, attachments, student/batch filters, and Brevo API integration.`,
      icon: "📧",
      badge: emailSettings.enabled ? "Active" : "Paused",
      badgeColor: emailSettings.enabled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800",
      featured: true,
    },
    {
      title: "WhatsApp Broadcast & Sender",
      href: "/admin/communication/whatsapp",
      desc: "Send instant WhatsApp broadcasts and configure automated RFID attendance alerts (Entry, Late, Departure) via Render Baileys microservice.",
      icon: "💬",
      badge: "WhatsApp",
      badgeColor: "bg-emerald-100 text-emerald-800",
      featured: true,
    },
    {
      title: "Message Templates",
      href: "/admin/communication/templates",
      desc: "Pre-designed circular, exam, emergency, and fee reminder templates with responsive mobile rendering.",
      icon: "📋",
      featured: true,
    },
    {
      title: "Communication History",
      href: "/admin/communication/history",
      desc: "Audit logs of past transmissions, student/staff reach counts, and timestamps.",
      icon: "📜",
      featured: true,
    },
    {
      title: "Delivery Reports",
      href: "/admin/communication/delivery-reports",
      desc: "Deliverability rates, recipient breakdowns, blocked address counts, and provider telemetry.",
      icon: "📊",
      featured: true,
    },
    {
      title: "SMS Broadcast",
      href: "/admin/communication/sms",
      desc: "Direct SMS gateway for urgent alerts, emergency notices, and guardian attendance updates.",
      icon: "📱",
    },
  ];

  const auxiliaryChannels = [
    {
      title: "Notice Board Mailer",
      href: "/admin/content/notices",
      desc: "Publish campus notices with auto-broadcast email dispatches.",
      icon: "📢",
    },
    {
      title: "Student Announcements",
      href: "/admin/communication/student-announcements",
      desc: "Portal updates for active and alumni student batches.",
      icon: "🎓",
    },
    {
      title: "Teacher Announcements",
      href: "/admin/communication/teacher-announcements",
      desc: "Faculty circulars, meeting notices, and department updates.",
      icon: "👨‍🏫",
    },
    {
      title: "Contact Messages",
      href: "/admin/communication/contact-messages",
      desc: "Public inquiries submitted via the website contact form.",
      icon: "📬",
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Communication Center</h1>
        <p className="text-sm text-gray-500 mt-1">
          Unified messaging, multi-channel student and teacher broadcasts, and delivery tracking.
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-bold text-gray-900">Core Communication Channels</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coreModules.map((ch) => (
            <Link
              key={ch.href}
              href={ch.href}
              className={`group rounded-xl border p-5 transition shadow-xs hover:shadow-md ${
                ch.featured
                  ? "border-purple-200 bg-gradient-to-br from-purple-50/70 to-white hover:border-purple-400"
                  : "border-gray-200 bg-white hover:border-blue-400"
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="text-3xl">{ch.icon}</span>
                {ch.badge && (
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${ch.badgeColor}`}>
                    {ch.badge}
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-base font-bold text-gray-900 group-hover:text-purple-700 transition">
                {ch.title}
              </h3>
              <p className="mt-1 text-xs text-gray-600 line-clamp-3 leading-relaxed">
                {ch.desc}
              </p>
              <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-purple-700">
                Open Channel &rarr;
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-gray-200">
        <h2 className="text-base font-bold text-gray-900">Auxiliary Portals &amp; Inboxes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {auxiliaryChannels.map((ch) => (
            <Link
              key={ch.href}
              href={ch.href}
              className="group rounded-xl border border-gray-200 bg-white p-4 shadow-xs hover:border-blue-300 hover:shadow-sm transition"
            >
              <span className="text-2xl">{ch.icon}</span>
              <h3 className="mt-2 text-sm font-bold text-gray-900 group-hover:text-blue-600 transition">
                {ch.title}
              </h3>
              <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                {ch.desc}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
