import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDownToLine, BookOpenText, LayoutDashboard, Settings2, Shield, Tags } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminSignOut } from "@/app/admin/sign-out";

export const instant = false;

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="admin-app" dir="rtl">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <span className="admin-brand-mark"><BookOpenText aria-hidden="true" size={20} /></span>
          <span><strong>مِنهاج</strong><small>مركز الإدارة</small></span>
        </Link>
        <div className="admin-sidebar-label">مساحة العمل</div>
        <nav aria-label="التنقل الإداري" className="admin-nav">
          <Link href="/admin"><LayoutDashboard aria-hidden="true" size={18} />نظرة عامة</Link>
          <Link href="/admin/materials"><BookOpenText aria-hidden="true" size={18} />المحتوى</Link>
          {admin.role === "manager" ? <><Link href="/admin/import"><ArrowDownToLine aria-hidden="true" size={18} />استيراد</Link><Link href="/admin/admins"><Shield aria-hidden="true" size={18} />المشرفون</Link></> : null}
          <Link href="/admin/topics"><Tags aria-hidden="true" size={18} />الموضوعات</Link>
          <Link href="/admin/settings"><Settings2 aria-hidden="true" size={18} />إعدادات الموقع</Link>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-user-chip">
            <span aria-hidden="true" className="admin-avatar">{admin.role === "manager" ? "م" : "م"}</span>
            <span className="admin-user-copy"><strong>{admin.role === "manager" ? "مدير" : "محرر"}</strong><small>{admin.email ?? "حساب مشرف"}</small></span>
          </div>
          <AdminSignOut />
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <span className="admin-breadcrumb">مِنهاج <span>/</span> الإدارة</span>
          <span className="admin-session"><i />جلسة آمنة</span>
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
