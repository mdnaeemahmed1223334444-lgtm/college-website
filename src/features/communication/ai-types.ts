export type AiProvider = "google" | "custom";

export interface GoogleAiKeyItem {
  id: string;
  name?: string;
  apiKey: string;
  isActive: boolean;
  addedAt: string;
}

export interface EmailTemplateItem {
  id: string;
  name: string;
  category: "institutional" | "urgent" | "celebration" | "clean" | "academic" | "custom";
  description: string;
  isBuiltIn?: boolean;
  badgeLabel: string;
  primaryColor: string;
  accentColor: string;
  sampleSubject?: string;
  sampleBody?: string;
  htmlTemplate?: string;
  aiPromptInstructions?: string;
  updatedAt?: string;
}

export interface EmailAiConfig {
  provider: AiProvider;
  googleKeys: GoogleAiKeyItem[];
  googleModel: string;
  customBaseUrl: string;
  customApiKey: string;
  customModel: string;
  defaultTone: "institutional" | "urgent" | "celebration" | "clean" | "academic";
  enabled: boolean;
}

export const defaultEmailAiConfig: EmailAiConfig = {
  provider: "google",
  googleKeys: [],
  googleModel: "gemini-3.8-flash",
  customBaseUrl: "https://api.openai.com/v1",
  customApiKey: "",
  customModel: "gpt-4o-mini",
  defaultTone: "institutional",
  enabled: true,
};

export const defaultBuiltInTemplates: EmailTemplateItem[] = [
  {
    id: "royal_institutional",
    name: "🏛️ Royal Institutional",
    category: "institutional",
    badgeLabel: "OFFICIAL NOTICE",
    primaryColor: "#1e3a8a", // Navy
    accentColor: "#c5a46d", // Gold
    description: "Deep Navy & Gold header, formal executive styling, official seal & registrar sign-off. Best for notices and administrative updates.",
    sampleSubject: "Official Notice: Academic Term Schedule & Campus Guidelines",
    sampleBody: "This is to notify all faculty and students that the upcoming academic semester will officially commence on Monday. Regular class attendance is mandatory. The updated routine has been published on the college portal.",
    htmlTemplate: `<div style="background-color: #f8fafc; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); padding: 24px; text-align: center; color: #ffffff;">
      <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; background-color: rgba(255,255,255,0.2); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); margin-bottom: 8px;">{{BADGE}}</span>
      <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; line-height: 1.3;">{{TITLE}}</h1>
    </div>
    <div style="padding: 28px 24px; color: #334155; font-size: 15px; line-height: 1.7;">
      {{CONTENT}}
    </div>
    <div style="background-color: #f8fafc; padding: 18px 24px; text-align: center; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px;">
      <p style="margin: 0; font-weight: 600; color: #1e293b;">Office of Administration &middot; {{COLLEGE_NAME}}</p>
      <p style="margin: 4px 0 0; font-size: 11px;">Official institutional circular delivered via campus network.</p>
    </div>
  </div>
</div>`,
    aiPromptInstructions: "Render with an authoritative deep navy (#1e3a8a) banner, gold (#c5a46d) border accent, formal seal badge 'OFFICIAL ANNOUNCEMENT', structured highlight cards for key dates, and official Office of the Principal sign-off.",
  },
  {
    id: "urgent_alert",
    name: "🚨 Urgent Exam & Campus Alert",
    category: "urgent",
    badgeLabel: "URGENT ALERT",
    primaryColor: "#b91c1c", // Crimson Red
    accentColor: "#fef2f2", // Soft Amber/Red
    description: "High-contrast crimson badge, alert highlight cards, deadline countdown styling. Best for exam dates, deadlines, and emergency alerts.",
    sampleSubject: "URGENT: Pre-Board Examination Schedule & Admit Card Distribution",
    sampleBody: "Urgent attention required: Admit card distribution for the upcoming term examination will close on Thursday at 2:00 PM. No students will be permitted in the exam hall without verified admit cards.",
    htmlTemplate: `<div style="background-color: #fef2f2; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 2px solid #ef4444; box-shadow: 0 4px 12px rgba(239,68,68,0.1);">
    <div style="background: linear-gradient(135deg, #991b1b 0%, #b91c1c 100%); padding: 24px; text-align: center; color: #ffffff;">
      <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; background-color: rgba(255,255,255,0.25); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); margin-bottom: 8px;">⚠️ {{BADGE}}</span>
      <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; line-height: 1.3;">{{TITLE}}</h1>
    </div>
    <div style="padding: 28px 24px; color: #1f2937; font-size: 15px; line-height: 1.7;">
      {{CONTENT}}
    </div>
    <div style="background-color: #fff1f2; padding: 16px 24px; text-align: center; border-top: 1px solid #fecdd3; color: #9f1239; font-size: 12px; font-weight: 600;">
      Urgent Notice &middot; {{COLLEGE_NAME}} &middot; Immediate compliance required
    </div>
  </div>
</div>`,
    aiPromptInstructions: "Render with a vibrant crimson/red warning banner (#b91c1c), high-contrast warning icon cards (⚠️), soft red background highlights (#fef2f2), bold deadline callouts, and an action button for downloading schedules.",
  },
  {
    id: "celebration_event",
    name: "🎉 Celebration & Gala Event",
    category: "celebration",
    badgeLabel: "CAMPUS CELEBRATION",
    primaryColor: "#4f46e5", // Indigo Gradient
    accentColor: "#a855f7", // Purple
    description: "Vibrant indigo-to-purple gradient header, festive cards, RSVP action button. Best for annual day, sports, cultural fests, and achievements.",
    sampleSubject: "Invitation: Annual Cultural Fest & Prize Giving Ceremony 2026",
    sampleBody: "We warmly invite you to celebrate the Annual Cultural Day of Hedayet Rashida Memorial Degree College (HRMDC)! Join us for student performances, honorary awards, and guest speaker sessions starting at 10:00 AM.",
    htmlTemplate: `<div style="background-color: #faf5ff; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e9d5ff; box-shadow: 0 4px 12px rgba(168,85,247,0.1);">
    <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 26px 20px; text-align: center; color: #ffffff;">
      <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; background-color: rgba(255,255,255,0.2); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); margin-bottom: 8px;">✨ {{BADGE}}</span>
      <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; line-height: 1.3;">{{TITLE}}</h1>
    </div>
    <div style="padding: 28px 24px; color: #334155; font-size: 15px; line-height: 1.7;">
      {{CONTENT}}
    </div>
    <div style="background-color: #faf5ff; padding: 18px 24px; text-align: center; border-top: 1px solid #f3e8ff; color: #6b21a8; font-size: 12px;">
      <p style="margin: 0; font-weight: 600;">{{COLLEGE_NAME}} &middot; Campus Events Committee</p>
    </div>
  </div>
</div>`,
    aiPromptInstructions: "Render with a festive modern gradient banner (Indigo #4f46e5 to Purple #7c3aed), celebratory icons (✨, 🏆, 🎭), stylized schedule timeline cards, and a prominent RSVP/Explore button.",
  },
  {
    id: "clean_minimalist",
    name: "📋 Modern Clean Minimalist",
    category: "clean",
    badgeLabel: "GENERAL UPDATE",
    primaryColor: "#0f172a", // Slate
    accentColor: "#0284c7", // Sky blue
    description: "Ultra-crisp typography, soft slate borders, high-readability bullet points. Best for routine circulars, newsletters, and quick updates.",
    sampleSubject: "Weekly Campus Digest: Important Announcements & Reminders",
    sampleBody: "Here is your weekly summary of campus activities, library book returns, and club meetings scheduled for the upcoming week. Please review the details below.",
    htmlTemplate: `<div style="background-color: #ffffff; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0; padding: 28px 24px;">
    <div style="border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px;">
      <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; background-color: #f1f5f9; color: #0f172a; margin-bottom: 6px;">{{BADGE}}</span>
      <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.3;">{{TITLE}}</h1>
    </div>
    <div style="color: #334155; font-size: 15px; line-height: 1.7;">
      {{CONTENT}}
    </div>
    <div style="margin-top: 28px; padding-top: 14px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; text-align: left;">
      <p style="margin: 0;">{{COLLEGE_NAME}} &middot; Internal Communications</p>
    </div>
  </div>
</div>`,
    aiPromptInstructions: "Render with ultra-clean modern typography, subtle slate borders (#e2e8f0), minimalist monochrome header with cyan/sky accent (#0284c7), crisp bullet cards, and ultra-readable paragraph line-height.",
  },
  {
    id: "academic_digest",
    name: "📜 Academic Dean's Circular",
    category: "academic",
    badgeLabel: "ACADEMIC CIRCULAR",
    primaryColor: "#065f46", // Emerald Green
    accentColor: "#d97706", // Amber
    description: "Deep emerald and warm amber styling, syllabus highlights, faculty contact information. Best for syllabus updates and academic affairs.",
    sampleSubject: "Academic Affairs Circular: Practical Classes & Lab Protocols",
    sampleBody: "Please be informed of the revised schedule for Physics, Chemistry, and Biology practical sessions. All students must wear lab coats and adhere strictly to laboratory safety standards.",
    htmlTemplate: `<div style="background-color: #f0fdf4; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #bbf7d0; box-shadow: 0 4px 12px rgba(22,101,52,0.06);">
    <div style="background: linear-gradient(135deg, #064e3b 0%, #065f46 100%); padding: 24px; text-align: center; color: #ffffff;">
      <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; background-color: rgba(255,255,255,0.2); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); margin-bottom: 8px;">📜 {{BADGE}}</span>
      <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; line-height: 1.3;">{{TITLE}}</h1>
    </div>
    <div style="padding: 28px 24px; color: #334155; font-size: 15px; line-height: 1.7;">
      {{CONTENT}}
    </div>
    <div style="background-color: #f0fdf4; padding: 18px 24px; text-align: center; border-top: 1px solid #dcfce7; color: #166534; font-size: 12px;">
      <p style="margin: 0; font-weight: 600;">Office of the Academic Dean &middot; {{COLLEGE_NAME}}</p>
    </div>
  </div>
</div>`,
    aiPromptInstructions: "Render with deep academic emerald green (#065f46) header, gold/amber badge (#d97706), lab equipment/instruction highlight boxes, and a departmental coordinator signature footer.",
  },
];

export function renderEmailTemplateHtml(
  templateHtml: string,
  params: {
    title?: string;
    content?: string;
    badge?: string;
    collegeName?: string;
    logoUrl?: string;
    date?: string;
  }
): string {
  let result = templateHtml || "";
  result = result.replace(/\{\{TITLE\}\}/g, params.title || "Announcement Title");
  result = result.replace(
    /\{\{CONTENT\}\}/g,
    params.content || "<p>Email message body goes here...</p>"
  );
  result = result.replace(/\{\{BADGE\}\}/g, params.badge || "OFFICIAL NOTICE");
  result = result.replace(
    /\{\{COLLEGE_NAME\}\}/g,
    params.collegeName || "Hedayet Rashida Memorial Degree College (HRMDC)"
  );
  result = result.replace(/\{\{LOGO_URL\}\}/g, params.logoUrl || "");
  result = result.replace(
    /\{\{DATE\}\}/g,
    params.date || new Date().toLocaleDateString("en-GB")
  );
  return result;
}
