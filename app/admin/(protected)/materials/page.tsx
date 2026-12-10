import Link from "next/link";
import { ArrowLeft, BookOpenText, Search, SlidersHorizontal } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const statusLabels: Record<string, string> = {
  imported: "مستورد",
  reviewed: "مراجَع",
  published: "منشور",
  hidden: "مخفي",
};

const statusValues = new Set(Object.keys(statusLabels));

export default async function AdminMaterialsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin();
  const { status, q = "" } = await searchParams;
  const safeStatus = status && statusValues.has(status) ? status : "";
  const query = q.trim().slice(0, 100);
  const supabase = createSupabaseAdminClient();

  let materials: Array<{ id: string; title: string; kind: string; status: string; lessons: { count: number }[] | null }> = [];
  let loadError = false;
  if (supabase) {
    let request = supabase.from("materials").select("id,title,kind,status,lessons(count)").order("updated_at", { ascending: false }).limit(100);
    if (safeStatus) request = request.eq("status", safeStatus);
    if (query) request = request.ilike("title", `%${query}%`);
    const result = await request;
    if (result.error) loadError = true;
    else materials = (result.data ?? []) as typeof materials;
  } else {
    loadError = true;
  }

  return (
    <>
      <section className="admin-page-heading">
        <div><p className="admin-kicker">مكتبة منهاج</p><h1>إدارة المحتوى</h1><p>راجع المواد، حرّر تفاصيلها، ثم جهّزها للنشر.</p></div>
        <span className="admin-total-pill"><BookOpenText aria-hidden="true" size={17} />{materials.length} مادة</span>
      </section>

      <form action="/admin/materials" className="admin-filter-bar" method="get">
        <label className="admin-search-box"><Search aria-hidden="true" size={18} /><span className="sr-only">ابحث عن مادة</span><input defaultValue={query} name="q" placeholder="ابحث عن عنوان…" /></label>
        <label className="admin-status-filter"><SlidersHorizontal aria-hidden="true" size={17} /><span className="sr-only">حالة المحتوى</span>
          <select defaultValue={safeStatus} name="status"><option value="">كل الحالات</option><option value="imported">مستورد</option><option value="reviewed">مراجَع</option><option value="published">منشور</option><option value="hidden">مخفي</option></select>
        </label>
        <button className="admin-button admin-button-primary" type="submit">تطبيق التصفية</button>
        {safeStatus || query ? <Link className="admin-clear-filter" href="/admin/materials">مسح</Link> : null}
      </form>

      <section aria-label="قائمة المحتوى" className="admin-material-table">
        <div className="admin-table-head"><span>المادة</span><span>النوع</span><span>الحلقات</span><span>الحالة</span><span /></div>
        {loadError ? <p className="admin-empty-state">تعذر تحميل المحتوى من قاعدة البيانات.</p> : null}
        {!loadError && !materials.length ? <p className="admin-empty-state">لا توجد مواد تطابق خيارات التصفية.</p> : null}
        {materials.map((item) => (
          <Link className="admin-material-row" href={`/admin/materials/${item.id}`} key={item.id}>
            <span className="admin-material-name"><i className="admin-material-symbol"><BookOpenText aria-hidden="true" size={18} /></i><strong>{item.title}</strong></span>
            <span className="admin-type-label">{item.kind === "series" ? "سلسلة" : "مادة"}</span>
            <span className="admin-lesson-count">{item.lessons?.[0]?.count ?? 0}</span>
            <span className={`admin-status-badge status-badge-${item.status}`}>{statusLabels[item.status] ?? item.status}</span>
            <ArrowLeft aria-hidden="true" className="admin-recent-arrow" size={17} />
          </Link>
        ))}
      </section>
      <p className="admin-table-footnote">يعرض هذا العرض أحدث 100 مادة. البيانات غير المنشورة لا تظهر في واجهة الموقع.</p>
    </>
  );
}
