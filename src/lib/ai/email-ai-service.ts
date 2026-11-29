import "server-only";
import { mainAdmin } from "@/lib/supabase/main-server";
import {
  type EmailAiConfig,
  defaultEmailAiConfig,
} from "@/features/communication/ai-types";

const AI_CONFIG_KEY = "email_ai_config";

/**
 * Resolves and auto-upgrades Google Gemini model IDs.
 * Google AI Studio deprecated gemini-2.0-flash and gemini-1.5-* in favor of gemini-3.8-flash.
 */
export function resolveGoogleModel(rawModel?: string): string {
  const m = (rawModel || "").trim();
  if (!m) return "gemini-3.8-flash";
  if (
    m.includes("gemini-2.0") ||
    m.includes("gemini-1.5") ||
    m === "gemini-pro" ||
    m === "gemini-flash"
  ) {
    if (m.includes("pro")) return "gemini-3.8-pro";
    return "gemini-3.8-flash";
  }
  return m;
}

/**
 * Loads current Email AI configuration from database or env fallbacks
 */
export async function getEmailAiConfig(): Promise<EmailAiConfig> {
  const supabase = mainAdmin();
  let dbConfig: Partial<EmailAiConfig> | null = null;

  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", AI_CONFIG_KEY)
        .maybeSingle();

      if (data?.value) {
        dbConfig = data.value;
      }
    } catch {
      // ignore
    }
  }

  // Fallback to process.env if no keys are in DB
  const envGeminiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "";

  const config: EmailAiConfig = {
    ...defaultEmailAiConfig,
    ...(dbConfig || {}),
  };

  // If DB has no google keys but env has one, populate as first key
  if (config.googleKeys.length === 0 && envGeminiKey) {
    config.googleKeys = [
      {
        id: "env-default",
        name: "Environment Key",
        apiKey: envGeminiKey,
        isActive: true,
        addedAt: new Date().toISOString(),
      },
    ];
  }

  return config;
}

/**
 * Saves Email AI configuration to site_settings table
 */
export async function saveEmailAiConfig(
  config: EmailAiConfig
): Promise<{ success: boolean; error?: string }> {
  const supabase = mainAdmin();
  if (!supabase) {
    return { success: false, error: "Database connection failed" };
  }

  try {
    const { error } = await supabase.from("site_settings").upsert({
      key: AI_CONFIG_KEY,
      value: config,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to save AI config" };
  }
}

/**
 * Tests connection to Google Gemini or Custom AI provider
 */
export async function testAiConnection(
  config?: EmailAiConfig
): Promise<{ success: boolean; message: string; latencyMs?: number }> {
  const activeConfig = config || (await getEmailAiConfig());
  const startTime = Date.now();

  try {
    if (activeConfig.provider === "google") {
      const activeKeys = activeConfig.googleKeys.filter(
        (k) => k.isActive && k.apiKey?.trim()
      );
      if (activeKeys.length === 0) {
        return {
          success: false,
          message:
            "No active Google AI Studio (Gemini) API keys found. Please add at least one valid key.",
        };
      }

      // Test the first active key
      const keyToTest = activeKeys[0].apiKey.trim();
      const model = resolveGoogleModel(activeConfig.googleModel);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${keyToTest}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: "Hello! Reply with exactly: AI connected." }],
            },
          ],
          generationConfig: {
            maxOutputTokens: 20,
          },
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const errMsg =
          errJson.error?.message || `HTTP ${res.status} ${res.statusText}`;
        return {
          success: false,
          message: `Google Gemini error: ${errMsg}`,
          latencyMs,
        };
      }

      const json = await res.json();
      const reply =
        json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Connected";

      return {
        success: true,
        message: `Successfully connected to Google AI Studio (${model}) in ${latencyMs}ms. Response: "${reply}"`,
        latencyMs,
      };
    } else {
      // Custom AI provider (OpenAI compatible)
      if (!activeConfig.customApiKey?.trim()) {
        return {
          success: false,
          message: "Custom AI API Key is required.",
        };
      }

      let baseUrl = (activeConfig.customBaseUrl || "https://api.openai.com/v1")
        .trim()
        .replace(/\/+$/, "");
      if (!baseUrl.endsWith("/chat/completions")) {
        baseUrl += "/chat/completions";
      }

      const model = activeConfig.customModel || "gpt-4o-mini";

      const res = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeConfig.customApiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "user", content: "Hello! Reply with exactly: Custom AI connected." },
          ],
          max_tokens: 20,
        }),
      });

      const latencyMs = Date.now() - startTime;

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const errMsg =
          errJson.error?.message || `HTTP ${res.status} ${res.statusText}`;
        return {
          success: false,
          message: `Custom AI error: ${errMsg}`,
          latencyMs,
        };
      }

      const json = await res.json();
      const reply =
        json.choices?.[0]?.message?.content?.trim() || "Connected";

      return {
        success: true,
        message: `Successfully connected to Custom AI (${model}) in ${latencyMs}ms. Response: "${reply}"`,
        latencyMs,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Connection failed: ${err.message || "Network error"}`,
      latencyMs: Date.now() - startTime,
    };
  }
}

/**
 * Converts raw email draft into a stunning, responsive, mobile (phone) & PC desktop compatible HTML email.
 * Includes automatic Gemini multi-key rotation on 429 quota errors.
 */
export async function generateBeautifiedEmailHtml({
  rawText,
  subject,
  style = "institutional",
  templateId,
  customPromptInstructions,
  primaryColor,
  accentColor,
  badgeLabel,
  collegeName = "Hedayet Rashida Memorial Degree College (HRMDC)",
  logoUrl,
}: {
  rawText: string;
  subject?: string;
  style?: string;
  templateId?: string;
  customPromptInstructions?: string;
  primaryColor?: string;
  accentColor?: string;
  badgeLabel?: string;
  collegeName?: string;
  logoUrl?: string;
}): Promise<{ success: boolean; html?: string; error?: string }> {
  if (!rawText || rawText.trim().length === 0) {
    return { success: false, error: "Please enter the raw text of your email." };
  }

  const config = await getEmailAiConfig();
  const title = subject?.trim() || "Official College Announcement";

  // Palette & style definitions
  let pColor = primaryColor || "#1e3a8a";
  let aColor = accentColor || "#c5a46d";
  let badge = badgeLabel || "OFFICIAL NOTICE";

  if (style === "urgent") {
    pColor = primaryColor || "#b91c1c";
    aColor = accentColor || "#fee2e2";
    badge = badgeLabel || "URGENT ALERT";
  } else if (style === "celebration") {
    pColor = primaryColor || "#4f46e5";
    aColor = accentColor || "#a855f7";
    badge = badgeLabel || "CAMPUS CELEBRATION";
  } else if (style === "clean") {
    pColor = primaryColor || "#0f172a";
    aColor = accentColor || "#0284c7";
    badge = badgeLabel || "CAMPUS UPDATE";
  } else if (style === "academic") {
    pColor = primaryColor || "#065f46";
    aColor = accentColor || "#d97706";
    badge = badgeLabel || "ACADEMIC CIRCULAR";
  }

  // System Prompt for generating clean, responsive, mobile & PC HTML email content
  const prompt = `You are an elite HTML email designer for "${collegeName}".
Your mission is to transform the user's raw message into a clean, modern, and 100% responsive HTML email body that looks stunning on smartphones (iOS Mail, Android Gmail) and desktop PCs (Outlook, Gmail Web).

### Core Parameters:
- College / Institution: ${collegeName}
- Subject / Headline: ${title}
- Visual Theme Style: ${style.toUpperCase()} (Primary Color: ${pColor}, Accent: ${aColor}, Badge: "${badge}")
${customPromptInstructions ? `- Custom Style Instructions: ${customPromptInstructions}` : ""}

### User's Raw Message:
"""
${rawText.trim()}
"""

### STRICT DESIGN AND CONTENT RULES:

1. **CRITICAL — NO LOGO AND NO TOP HEADER BANNER:**
   - DO NOT render the college logo (<img src="...">) or a top college name banner.
   - The email delivery system ALREADY provides the official top header with the college logo and name.
   - Outputting another logo or header creates an unwanted duplicate logo. Focus ONLY on the inner content card.

2. **CRITICAL — ZERO FABRICATION / STRICT CONTENT FIDELITY:**
   - Do NOT invent, assume, or add new dates, deadlines, policies, office hours, phone numbers, or details that the user did NOT write in their draft.
   - Polish grammar, formatting, and tone, but strictly preserve the exact scope and facts of the user's message.
   - Do NOT add filler paragraphs, unnecessary greetings, or unsolicited instructions.

3. **CRITICAL — NO BROKEN OR FAKE BUTTONS:**
   - NEVER generate a call-to-action button (such as 'Take Action', 'Read More', 'Confirm Attendance', or <a href="#">) unless the user's text explicitly contains a specific web URL (https://...) or explicitly asks for a link button.
   - If no specific URL was provided, DO NOT render any button or link tag.

4. **Architecture & Markup (100% Fluid & Mobile/PC Responsive):**
   - Output ONLY clean HTML markup. NO \`\`\`html or markdown wrapper.
   - Use an inner card structure with max-width 600px and 100% mobile width:
     <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.65;">
       <!-- Badge Tag -->
       <div style="margin-bottom: 12px;">
         <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; background-color: ${pColor}15; color: ${pColor}; border: 1px solid ${pColor}30;">
           ${badge}
         </span>
       </div>

       <!-- Subject Heading -->
       <h1 style="margin: 0 0 16px 0; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.35; letter-spacing: -0.01em;">
         ${title}
       </h1>

       <!-- Formatted Body Paragraphs -->
       ... Format the user's exact content faithfully with clean <p style="margin: 0 0 14px 0; font-size: 15px; color: #334155; line-height: 1.7;"> tags ...

       <!-- Key Info Highlight (ONLY IF USER TEXT CONTAINS SPECIFIC DATES/TIMES/POINTS) -->
       ... If user text specifically lists key points, use:
       <div style="background-color: #f8fafc; border-left: 4px solid ${pColor}; border-radius: 6px; padding: 14px 18px; margin: 18px 0; font-size: 14px; color: #1e293b;">
         ...
       </div> ...

       <!-- Institutional Sign-Off -->
       <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">
         <p style="margin: 0; font-weight: 600; color: #334155;">Office of Administration</p>
         <p style="margin: 2px 0 0; font-size: 12px;">${collegeName}</p>
       </div>
     </div>

5. **100% INLINE CSS Only:**
   - Every style must be an inline style attribute.
   - Do NOT use <style> tags or external stylesheets.
   - Every single <table>, <tr>, <td>, <p>, <span>, <a>, <h1> MUST have full inline style="..." properties.
   - Do NOT use <style> tags or external CSS classes.`;

  try {
    if (config.provider === "google") {
      const activeKeys = config.googleKeys.filter(
        (k) => k.isActive && k.apiKey?.trim()
      );
      if (activeKeys.length === 0) {
        return {
          success: false,
          error:
            "No active Google AI Studio (Gemini) API keys configured. Please configure your key in Email Settings.",
        };
      }

      const model = resolveGoogleModel(config.googleModel);
      let lastError = "";

      // Try active keys with automatic fallback on 429 quota or errors
      for (let i = 0; i < activeKeys.length; i++) {
        const keyItem = activeKeys[i];
        const apiKey = keyItem.apiKey.trim();
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 3500,
              },
            }),
          });

          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            const errMessage =
              errJson.error?.message || `HTTP ${res.status} ${res.statusText}`;

            // If quota limit (429), try next key in list
            if (res.status === 429 || errMessage.toLowerCase().includes("quota")) {
              lastError = `Key ${keyItem.name || i + 1} reached quota.`;
              continue;
            } else {
              lastError = errMessage;
              continue;
            }
          }

          const json = await res.json();
          let generated =
            json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

          if (!generated) {
            lastError = "AI returned empty content.";
            continue;
          }

          // Strip markdown code block if present
          generated = cleanMarkdownCodeblock(generated);
          return { success: true, html: generated };
        } catch (fetchErr: any) {
          lastError = fetchErr.message;
        }
      }

      return {
        success: false,
        error: `Google AI generation failed: ${lastError || "All API keys were exhausted."}`,
      };
    } else {
      // Custom AI Provider (OpenAI Compatible)
      if (!config.customApiKey?.trim()) {
        return {
          success: false,
          error: "Custom AI API Key is required.",
        };
      }

      let baseUrl = (config.customBaseUrl || "https://api.openai.com/v1")
        .trim()
        .replace(/\/+$/, "");
      if (!baseUrl.endsWith("/chat/completions")) {
        baseUrl += "/chat/completions";
      }

      const model = config.customModel || "gpt-4o-mini";

      const res = await fetch(baseUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.customApiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "You are an expert HTML email designer. Output ONLY valid inline-styled HTML without markdown backticks.",
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.35,
          max_tokens: 3500,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          error:
            errJson.error?.message || `Custom AI HTTP ${res.status}: ${res.statusText}`,
        };
      }

      const json = await res.json();
      let generated = json.choices?.[0]?.message?.content?.trim();

      if (!generated) {
        return { success: false, error: "Custom AI returned empty output." };
      }

      generated = cleanMarkdownCodeblock(generated);
      return { success: true, html: generated };
    }
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "Failed to generate email template with AI",
    };
  }
}

function cleanMarkdownCodeblock(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith("```html")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}
