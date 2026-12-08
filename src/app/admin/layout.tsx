import AdminPortalShell from "@/components/admin/AdminPortalShell";
import { requireRole } from "@/lib/auth/current-user";
import { adminNav } from "@/config/navigation/admin";
import { getBrandingSettings } from "@/features/website/queries";

export const dynamic = "force-dynamic";

// Only the "admin" role may enter. (middleware.ts is the first check, this is the second.)
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, branding] = await Promise.all([
    requireRole(["admin"]),
    getBrandingSettings(),
  ]);

  return (
    <AdminPortalShell
      nav={adminNav}
      userName={user.fullName}
      collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      shortName={branding.shortName || "HRMDC"}
      logoUrl={branding.logoUrl}
    >
      {children}
    </AdminPortalShell>
  );
}
