import { requireStaffPage } from "@/lib/auth";
import { AdminNav } from "@/components/admin/nav";
import { adminSignOut } from "../login/actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaffPage();
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <AdminNav role={user.role} email={user.email ?? ""} signOut={adminSignOut} />
      <main id="main" className="min-w-0 px-4 py-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
