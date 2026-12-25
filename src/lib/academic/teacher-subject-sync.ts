import type { StaffProfileRecord } from "@/features/staff/types";

export type StudyGroupKey = "science" | "business_studies" | "humanities";

export function inferStudyGroupFromText(text?: string | null): StudyGroupKey | null {
  if (!text) return null;
  const s = text.toLowerCase();
  if (s.includes("science")) return "science";
  if (s.includes("business") || s.includes("commerce")) return "business_studies";
  if (s.includes("humanities") || s.includes("arts")) return "humanities";
  return null;
}

/**
 * Normalizes strings like "Class XI - Science A" and "XI Science A" into "xisciencea"
 * so section matching works across Class & Section Allocation, Subject Matrix, and Staff List.
 */
export function normalizeSectionToken(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/\bclass\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

export function sectionMatchesCode(assignedClass: string, sectionCode: string): boolean {
  const a = normalizeSectionToken(assignedClass);
  const b = normalizeSectionToken(sectionCode);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  // Also match broad group assignments like "xiiall" or "xiscience"
  if (a.endsWith("all")) {
    const prefix = a.slice(0, -3);
    if (b.startsWith(prefix)) return true;
  }
  return false;
}

function extractPaperNumber(s: string): "1" | "2" | null {
  if (/\b(1st|first|1)\b|paper\s*1|1st\s*&?\s*2nd/.test(s)) {
    if (/1st\s*&\s*2nd/.test(s)) return null; // covers both papers
    return "1";
  }
  if (/\b(2nd|second|2)\b|paper\s*2/.test(s)) return "2";
  return null;
}

export function normalizeSubjectTokens(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/information\s*(?:&|and)\s*communication\s*tech(?:nology)?/g, "ict")
    .replace(/\bhigher\s+mathematics\b/g, "higher math")
    .replace(/\bbusiness\s+organization\s*(?:&|and)?\s*management?\b/g, "business organization")
    .replace(/\bbusiness\s+org\b/g, "business organization")
    .replace(/\bfinance,?\s*banking\s*(?:&|and)?\s*insurance?\b/g, "finance banking")
    .replace(/\bfinance\s*(?:&|and)\s*banking\b/g, "finance banking")
    .replace(/\bcivics\s*(?:&|and)?\s*good\s*governance\b/g, "civics governance")
    .replace(/\bislamic\s+history\s*(?:&|and)?\s*culture\b/g, "islamic history")
    .replace(/\b(1st|2nd|first|second|paper|theory|and|&|lab)\b/g, " ")
    .replace(/[().,/\-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function subjectsMatch(routineSubject?: string | null, assignedSubject?: string | null): boolean {
  if (!routineSubject || !assignedSubject) return false;
  const rRaw = routineSubject.toLowerCase().trim();
  const aRaw = assignedSubject.toLowerCase().trim();
  if (!rRaw || !aRaw) return false;
  if (rRaw === aRaw) return true;

  // Check Practical distinction: don't map a 1st/2nd theory paper onto Practical unless assigned says Practical
  const rIsPrac = rRaw.includes("practical") || rRaw.includes("lab");
  const aIsPrac = aRaw.includes("practical") || aRaw.includes("lab");
  if (rIsPrac !== aIsPrac) {
    // Exception: "Information & Communication Technology (Theory & Lab)" or generic "ICT" matches "ICT Lab"
    const rCore = normalizeSubjectTokens(rRaw);
    const aCore = normalizeSubjectTokens(aRaw);
    if (!(rCore === "ict" && aCore === "ict")) {
      return false;
    }
  }

  // If both specify a paper number (1 vs 2), they must match
  const rPaper = extractPaperNumber(rRaw);
  const aPaper = extractPaperNumber(aRaw);
  if (rPaper && aPaper && rPaper !== aPaper) return false;

  const rNorm = normalizeSubjectTokens(rRaw);
  const aNorm = normalizeSubjectTokens(aRaw);
  if (!rNorm || !aNorm) return false;

  return rNorm === aNorm || rNorm.includes(aNorm) || aNorm.includes(rNorm);
}

/**
 * Finds the best matching teacher for a routine slot based on assigned_subjects and assigned_classes.
 */
export function findTeacherForRoutineSlot(
  teachers: StaffProfileRecord[],
  subject: string,
  studyGroup?: string | null
): StaffProfileRecord | null {
  if (!subject || !teachers.length) return null;
  const targetGroup = studyGroup ? inferStudyGroupFromText(studyGroup) || studyGroup : null;

  let bestTeacher: StaffProfileRecord | null = null;
  let bestScore = 0;

  for (const t of teachers) {
    const subs = t.assigned_subjects || [];
    if (subs.length === 0) continue;

    const hasSubject = subs.some((s) => subjectsMatch(subject, s));
    if (!hasSubject) continue;

    let score = 10;
    const classes = t.assigned_classes || [];
    if (targetGroup && classes.length > 0) {
      const matchesGroup = classes.some((c) => {
        const g = inferStudyGroupFromText(c);
        return g === targetGroup || c.toLowerCase().includes("all");
      });
      if (matchesGroup) {
        score += 5;
      } else {
        // Teacher is assigned to a specific OTHER group only, still allow as weak fallback unless exact group exists
        score -= 4;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestTeacher = t;
    }
  }

  return bestTeacher;
}
