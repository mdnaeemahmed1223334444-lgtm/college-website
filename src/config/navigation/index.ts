import type { NavNode } from "@/types/navigation";
import { publicNav } from "./public";
import { studentNav } from "./student";
import { teacherNav } from "./teacher";
import { adminNav } from "./admin";

export { publicNav, studentNav, teacherNav, adminNav };

const allTrees: NavNode[][] = [publicNav, studentNav, teacherNav, adminNav];

// Secondary & legacy routes to ensure existing URLs resolve cleanly
const legacyNodes: Record<string, NavNode> = {
  "/admin/staff/subjects": { title: "Subject Assignment", href: "/admin/staff/subjects" },
  "/admin/academic/sections": { title: "Manage Sections", href: "/admin/academic/sections" },
  "/admin/attendance/deadlines": { title: "Attendance Deadlines", href: "/admin/attendance/deadlines" },
  "/admin/admissions/verification": { title: "Applicant Verification", href: "/admin/admissions/verification" },
  "/admin/users/permissions": { title: "Assign Permissions", href: "/admin/users/permissions" },
  "/admin/security": { title: "Security Settings & Logs", href: "/admin/security" },
  "/admin/security/restore": { title: "Database Restore", href: "/admin/security/restore" },
  "/admin/security/admin-history": { title: "Admin Action History", href: "/admin/security/admin-history" },
  "/admin/security/login-security": { title: "Login Security", href: "/admin/security/login-security" },
  "/admin/settings/website": { title: "Website Configuration", href: "/admin/settings/website" },
  "/admin/settings/features": { title: "Feature Configuration", href: "/admin/settings/features" },
  "/admin/content/page-editor": { title: "Page Content Editor", href: "/admin/content/page-editor" },
  "/admin/content/email": { title: "Email Broadcast & Sender", href: "/admin/content/email" },
  "/admin/website/homepage-sections": { title: "Front Page Sections", href: "/admin/website/homepage-sections" },
};

function search(nodes: NavNode[], href: string): NavNode | null {
  for (const node of nodes) {
    if (node.href === href) return node;
    if (node.children) {
      const found = search(node.children, href);
      if (found) return found;
    }
  }
  return null;
}

export function findNode(href: string): NavNode | null {
  for (const tree of allTrees) {
    const found = search(tree, href);
    if (found) return found;
  }
  return legacyNodes[href] ?? null;
}

/** Parent route that exists in the config (for "Back" links). */
export function findParent(href: string): NavNode | null {
  const parts = href.split("/").filter(Boolean);
  while (parts.length > 1) {
    parts.pop();
    const node = findNode("/" + parts.join("/"));
    if (node) return node;
  }
  return null;
}
