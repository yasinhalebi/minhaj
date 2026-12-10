import type { Metadata } from "next";
import { ArrowDownToLine } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { PlaylistImportForm } from "@/app/admin/(protected)/import/import-form";

export const metadata: Metadata = { title: "استيراد سلسلة من YouTube" };

export default async function AdminImportPage() {
  await requireManager();
  return (
    <>
      <section className="admin-page-heading"><div><p className="admin-kicker">مصدر المحتوى</p><h1>استيراد من YouTube</h1><p>أضف سلسلة جديدة من قناة الشيخ أحمد السيد.</p></div><span className="admin-total-pill"><ArrowDownToLine aria-hidden="true" size={16} />للمدير فقط</span></section>
      <section className="admin-import-panel"><div className="admin-import-panel-heading"><span className="admin-import-icon"><ArrowDownToLine aria-hidden="true" size={20} /></span><div><h2>أدخل رابط قائمة التشغيل</h2><p>ستعاين محتواها أولًا، ثم تختار استيرادها إلى لوحة منهاج.</p></div></div><PlaylistImportForm /></section>
    </>
  );
}
