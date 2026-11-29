"use client";

import { useState, useTransition } from "react";
import {
  type EmailTemplateItem,
  defaultBuiltInTemplates,
  renderEmailTemplateHtml,
} from "@/features/communication/ai-types";
import {
  saveEmailTemplateAction,
  deleteEmailTemplateAction,
  resetEmailTemplatesAction,
} from "@/features/communication/ai-actions";

interface Props {
  initialTemplates: EmailTemplateItem[];
  onSelectTemplateForCompose?: (template: EmailTemplateItem) => void;
  collegeName?: string;
  logoUrl?: string;
}

export default function EmailTemplateManager({
  initialTemplates,
  onSelectTemplateForCompose,
  collegeName = "Hedayet Rashida Memorial Degree College (HRMDC)",
  logoUrl,
}: Props) {
  const [templates, setTemplates] = useState<EmailTemplateItem[]>(initialTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplateItem>(
    initialTemplates[0] || null
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewViewMode, setPreviewViewMode] = useState<"render" | "code">("render");
  const [isEditing, setIsEditing] = useState(false);
  const [editorTab, setEditorTab] = useState<"visual" | "html">("visual");
  const [editingTemplate, setEditingTemplate] = useState<Partial<EmailTemplateItem> | null>(
    null
  );
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const getDefaultHtmlForStyle = (primary = "#1e3a8a", badge = "OFFICIAL NOTICE") => `
<div style="background-color: #f8fafc; padding: 20px 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    <div style="background: ${primary}; padding: 24px; text-align: center; color: #ffffff;">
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
</div>`.trim();

  const handleCreateNew = () => {
    setEditingTemplate({
      id: `custom-tpl-${Date.now()}`,
      name: "New Custom HTML Template",
      category: "custom",
      badgeLabel: "OFFICIAL NOTICE",
      primaryColor: "#1e3a8a",
      accentColor: "#c5a46d",
      description: "Direct custom HTML template with responsive layout for phone and PC.",
      sampleSubject: "Important Announcement: Event Schedule & Instructions",
      sampleBody:
        "Please note the following important schedule details for the upcoming academic session...",
      htmlTemplate: getDefaultHtmlForStyle("#1e3a8a", "OFFICIAL NOTICE"),
      aiPromptInstructions:
        "Render with clean card sections and clear bullet points without fabricating extra details.",
      isBuiltIn: false,
    });
    setEditorTab("html"); // Open directly to HTML editor tab
    setIsEditing(true);
  };

  const handleEdit = (tpl: EmailTemplateItem) => {
    const fallbackHtml =
      tpl.htmlTemplate ||
      defaultBuiltInTemplates.find((d) => d.id === tpl.id)?.htmlTemplate ||
      getDefaultHtmlForStyle(tpl.primaryColor, tpl.badgeLabel);

    setEditingTemplate({ ...tpl, htmlTemplate: fallbackHtml });
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!editingTemplate || !editingTemplate.name?.trim()) {
      showToast("error", "Please provide a valid template name.");
      return;
    }

    const tplToSave: EmailTemplateItem = {
      id: editingTemplate.id || `custom-tpl-${Date.now()}`,
      name: editingTemplate.name.trim(),
      category: editingTemplate.category || "custom",
      badgeLabel: editingTemplate.badgeLabel?.trim() || "NOTICE",
      primaryColor: editingTemplate.primaryColor || "#1e3a8a",
      accentColor: editingTemplate.accentColor || "#c5a46d",
      description: editingTemplate.description?.trim() || "",
      sampleSubject: editingTemplate.sampleSubject?.trim() || "Official Announcement",
      sampleBody: editingTemplate.sampleBody?.trim() || "",
      htmlTemplate:
        editingTemplate.htmlTemplate?.trim() ||
        getDefaultHtmlForStyle(editingTemplate.primaryColor, editingTemplate.badgeLabel),
      aiPromptInstructions: editingTemplate.aiPromptInstructions?.trim() || "",
      isBuiltIn: editingTemplate.isBuiltIn ?? false,
    };

    startTransition(async () => {
      const res = await saveEmailTemplateAction(tplToSave);
      if (res.success && res.template) {
        setTemplates((prev) => {
          const idx = prev.findIndex((t) => t.id === res.template!.id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = res.template!;
            return next;
          }
          return [res.template!, ...prev];
        });
        setSelectedTemplate(res.template);
        setIsEditing(false);
        setEditingTemplate(null);
        showToast("success", `Template "${res.template.name}" saved successfully!`);
      } else {
        showToast("error", res.error || "Failed to save template.");
      }
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete template "${name}"?`)) return;

    startTransition(async () => {
      const res = await deleteEmailTemplateAction(id);
      if (res.success) {
        const next = templates.filter((t) => t.id !== id);
        setTemplates(next);
        if (selectedTemplate?.id === id) {
          setSelectedTemplate(next[0] || null);
        }
        showToast("success", `Template "${name}" deleted.`);
      } else {
        showToast("error", res.error || "Failed to delete template.");
      }
    });
  };

  const handleResetDefaults = () => {
    if (!confirm("Reset all templates back to default system templates?")) return;

    startTransition(async () => {
      const res = await resetEmailTemplatesAction();
      if (res.success && res.templates) {
        setTemplates(res.templates);
        setSelectedTemplate(res.templates[0]);
        showToast("success", "Templates reset to defaults.");
      } else {
        showToast("error", res.error || "Failed to reset templates.");
      }
    });
  };

  const insertPlaceholderTag = (tag: string) => {
    if (!editingTemplate) return;
    const current = editingTemplate.htmlTemplate || "";
    setEditingTemplate({
      ...editingTemplate,
      htmlTemplate: current + tag,
    });
  };

  const quickColorPresets = [
    { label: "Navy & Gold", primary: "#1e3a8a", accent: "#c5a46d" },
    { label: "Crimson Alert", primary: "#b91c1c", accent: "#fee2e2" },
    { label: "Indigo & Purple", primary: "#4f46e5", accent: "#a855f7" },
    { label: "Emerald & Amber", primary: "#065f46", accent: "#d97706" },
    { label: "Slate Minimal", primary: "#0f172a", accent: "#0284c7" },
    { label: "Teal Modern", primary: "#0d9488", accent: "#ccfbf1" },
  ];

  // Prepare rendered preview HTML for the selected template
  const activeTplForPreview = isEditing && editingTemplate ? (editingTemplate as EmailTemplateItem) : selectedTemplate;
  const renderedHtml = activeTplForPreview
    ? renderEmailTemplateHtml(
        activeTplForPreview.htmlTemplate ||
          defaultBuiltInTemplates.find((d) => d.id === activeTplForPreview.id)?.htmlTemplate ||
          getDefaultHtmlForStyle(activeTplForPreview.primaryColor, activeTplForPreview.badgeLabel),
        {
          title: activeTplForPreview.sampleSubject || "Official Campus Notice & Schedule",
          content: `<p>${(activeTplForPreview.sampleBody || "This is an official announcement from the administration. Regular class attendance is mandatory for all students.").replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br/>")}</p>`,
          badge: activeTplForPreview.badgeLabel || "OFFICIAL NOTICE",
          collegeName,
          logoUrl,
        }
      )
    : "";

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-xs font-bold shadow-2xl border ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-rose-50 border-rose-300 text-rose-900"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🎨</span>
            <h2 className="text-base font-bold text-gray-900">
              HTML Email Templates & Style Library
            </h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Directly customize, edit, and save full HTML email templates. You can edit existing template HTML code or create new templates from scratch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={isPending}
            className="rounded-xl border border-gray-300 bg-white hover:bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 shadow-2xs transition cursor-pointer"
          >
            🔄 Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleCreateNew}
            disabled={isPending}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>➕</span>
            <span>Create Custom HTML Template</span>
          </button>
        </div>
      </div>

      {/* Editor Modal / Inline Drawer */}
      {isEditing && editingTemplate && (
        <div className="rounded-2xl border-2 border-blue-400 bg-white p-5 shadow-lg space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">✏️</span>
              <h3 className="text-sm font-bold text-gray-900">
                {editingTemplate.isBuiltIn ? "Customize Template HTML & Style" : "Create / Edit HTML Template"}
              </h3>
            </div>

            {/* Editor Mode Tabs */}
            <div className="flex items-center bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-xs">
              <button
                type="button"
                onClick={() => setEditorTab("visual")}
                className={`px-3 py-1 font-bold rounded-md transition ${
                  editorTab === "visual"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                🎨 Visual / Colors
              </button>
              <button
                type="button"
                onClick={() => setEditorTab("html")}
                className={`px-3 py-1 font-mono font-bold rounded-md transition flex items-center gap-1 ${
                  editorTab === "html"
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <span>&lt;/&gt;</span>
                <span>HTML Code Editor</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setEditingTemplate(null);
              }}
              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 text-sm cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* TAB 1: VISUAL SETTINGS */}
          {editorTab === "visual" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Template Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editingTemplate.name || ""}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, name: e.target.value })
                    }
                    placeholder="e.g. 🏆 Annual Sports Day Notice"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-900 font-semibold focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Badge Tag Text
                  </label>
                  <input
                    type="text"
                    value={editingTemplate.badgeLabel || ""}
                    onChange={(e) =>
                      setEditingTemplate({ ...editingTemplate, badgeLabel: e.target.value })
                    }
                    placeholder="e.g. OFFICIAL NOTICE, SPORTS FEST 2026"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-mono text-gray-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Primary Brand Color (Banner & Accents)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editingTemplate.primaryColor || "#1e3a8a"}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, primaryColor: e.target.value })
                      }
                      className="h-9 w-12 rounded-lg border border-gray-300 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTemplate.primaryColor || "#1e3a8a"}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, primaryColor: e.target.value })
                      }
                      className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-xs font-mono text-gray-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Accent / Border Highlight Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editingTemplate.accentColor || "#c5a46d"}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, accentColor: e.target.value })
                      }
                      className="h-9 w-12 rounded-lg border border-gray-300 p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingTemplate.accentColor || "#c5a46d"}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, accentColor: e.target.value })
                      }
                      className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-xs font-mono text-gray-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Quick presets */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Quick Color Combinations:
                </label>
                <div className="flex flex-wrap gap-2">
                  {quickColorPresets.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setEditingTemplate({
                          ...editingTemplate,
                          primaryColor: preset.primary,
                          accentColor: preset.accent,
                        })
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs hover:border-blue-400 cursor-pointer shadow-2xs"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.accent }}
                      />
                      <span className="text-gray-700 font-medium">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Description & Usage
                </label>
                <input
                  type="text"
                  value={editingTemplate.description || ""}
                  onChange={(e) =>
                    setEditingTemplate({ ...editingTemplate, description: e.target.value })
                  }
                  placeholder="e.g. Formal gold and navy theme for term end examinations and holiday circulars."
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  AI Generation Guidelines for this Style
                </label>
                <textarea
                  rows={2}
                  value={editingTemplate.aiPromptInstructions || ""}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      aiPromptInstructions: e.target.value,
                    })
                  }
                  placeholder="e.g. Render with prominent alert icons, emphasize strict deadlines, and avoid unnecessary filler."
                  className="w-full rounded-xl border border-gray-300 p-3 text-xs text-gray-900 focus:border-blue-500 focus:outline-none leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB 2: HTML TEMPLATE CODE EDITOR */}
          {editorTab === "html" && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                <span className="text-xs font-bold text-gray-700">
                  ⚡ Quick Placeholders (Click to insert at bottom):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "{{TITLE}}", val: "{{TITLE}}" },
                    { label: "{{CONTENT}}", val: "{{CONTENT}}" },
                    { label: "{{BADGE}}", val: "{{BADGE}}" },
                    { label: "{{COLLEGE_NAME}}", val: "{{COLLEGE_NAME}}" },
                    { label: "{{DATE}}", val: "{{DATE}}" },
                    {
                      label: "+ Highlight Card",
                      val: `\n<div style="background-color: #f8fafc; border-left: 4px solid #1e40af; border-radius: 6px; padding: 14px 18px; margin: 18px 0; font-size: 14px; color: #1e293b;">\n  <strong>📌 Important Note:</strong> Details here...\n</div>`,
                    },
                  ].map((btn, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => insertPlaceholderTag(btn.val)}
                      className="px-2 py-0.5 rounded border border-gray-300 bg-white hover:bg-blue-50 text-[11px] font-mono font-bold text-gray-800 shadow-2xs"
                    >
                      {btn.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTemplate({
                        ...editingTemplate,
                        htmlTemplate: getDefaultHtmlForStyle(
                          editingTemplate.primaryColor,
                          editingTemplate.badgeLabel
                        ),
                      })
                    }
                    className="px-2 py-0.5 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[11px] font-bold text-amber-800"
                  >
                    Reset to Standard HTML
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Full Template HTML Source Code:
                </label>
                <textarea
                  rows={14}
                  value={editingTemplate.htmlTemplate || ""}
                  onChange={(e) =>
                    setEditingTemplate({
                      ...editingTemplate,
                      htmlTemplate: e.target.value,
                    })
                  }
                  className="w-full p-4 font-mono text-xs text-green-400 bg-gray-950 rounded-xl border border-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed shadow-inner"
                  placeholder="Paste or write your responsive HTML email template here..."
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  💡 Tips: Use <code className="bg-gray-100 px-1 py-0.5 rounded font-mono text-indigo-700">{"{{TITLE}}"}</code> for the headline and <code className="bg-gray-100 px-1 py-0.5 rounded font-mono text-indigo-700">{"{{CONTENT}}"}</code> where the email body paragraphs belong. All changes render live in the preview on the right!
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setEditingTemplate(null);
              }}
              className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isPending}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <span>💾</span>
              <span>{isPending ? "Saving..." : "Save Template"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Layout: Template Cards on Left, Live Mobile/PC Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Template List Column */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">
            Available Styles & Templates ({templates.length})
          </div>

          <div className="space-y-2.5">
            {templates.map((tpl) => {
              const isSelected = selectedTemplate?.id === tpl.id;

              return (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedTemplate(tpl)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20 shadow-xs"
                      : "border-gray-200 bg-white hover:border-gray-300 shadow-2xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0 border border-black/10 shadow-2xs"
                        style={{ backgroundColor: tpl.primaryColor }}
                      />
                      <span className="font-bold text-xs text-gray-900">{tpl.name}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <span
                        className="rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider"
                        style={{
                          backgroundColor: `${tpl.primaryColor}15`,
                          color: tpl.primaryColor,
                        }}
                      >
                        {tpl.badgeLabel}
                      </span>
                      {tpl.isBuiltIn ? (
                        <span className="rounded-full bg-gray-100 text-gray-600 px-1.5 py-0.2 text-[8px] font-bold">
                          Built-in
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-1.5 py-0.2 text-[8px] font-bold">
                          Custom HTML
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                    {tpl.description}
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-gray-100">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(tpl);
                        }}
                        className="rounded-lg bg-white border border-gray-200 hover:bg-gray-50 px-2 py-1 text-[11px] font-bold text-gray-700 shadow-2xs transition"
                      >
                        ✏️ Edit HTML / Style
                      </button>
                      {!tpl.isBuiltIn && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(tpl.id, tpl.name);
                          }}
                          className="rounded-lg bg-white border border-rose-200 hover:bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 shadow-2xs transition"
                        >
                          🗑️
                        </button>
                      )}
                    </div>

                    {onSelectTemplateForCompose && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTemplateForCompose(tpl);
                        }}
                        className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-2xs transition flex items-center gap-1"
                      >
                        <span>Use in Compose</span>
                        <span>&rarr;</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Example Preview Column (Switchable Phone & PC & Code/Render) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">
              Live Preview: {activeTplForPreview?.name || "Select a template"}
            </div>

            <div className="flex items-center gap-2">
              {/* Code vs Render Toggle */}
              <div className="flex items-center bg-gray-100 rounded-xl p-0.5 border border-gray-200 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewViewMode("render")}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    previewViewMode === "render"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  👁️ Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewMode("code")}
                  className={`px-2.5 py-1 rounded-lg font-mono font-bold transition ${
                    previewViewMode === "code"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  &lt;/&gt; Code
                </button>
              </div>

              {/* Device Toggle */}
              <div className="flex items-center bg-gray-100 rounded-xl p-0.5 border border-gray-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewDevice === "desktop"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <span>💻</span>
                  <span>PC</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewDevice === "mobile"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <span>📱</span>
                  <span>Phone</span>
                </button>
              </div>
            </div>
          </div>

          {activeTplForPreview ? (
            <div
              className={`rounded-2xl border border-gray-300 bg-gray-100 p-4 transition-all mx-auto flex justify-center shadow-inner ${
                previewDevice === "mobile" ? "max-w-[390px]" : "w-full"
              }`}
            >
              {previewViewMode === "code" ? (
                <div className="w-full bg-gray-950 text-green-400 p-4 rounded-xl font-mono text-xs overflow-x-auto max-h-[500px]">
                  <pre>{activeTplForPreview.htmlTemplate || getDefaultHtmlForStyle(activeTplForPreview.primaryColor, activeTplForPreview.badgeLabel)}</pre>
                </div>
              ) : (
                /* Responsive Mockup Container */
                <div
                  className={`w-full bg-white rounded-xl overflow-hidden shadow-md border border-gray-200 transition-all ${
                    previewDevice === "mobile" ? "max-w-[360px]" : "max-w-[580px]"
                  }`}
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              )}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-400 border border-dashed rounded-xl bg-gray-50">
              Select a template to view preview
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
