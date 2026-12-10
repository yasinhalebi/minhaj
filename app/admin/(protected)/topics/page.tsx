import type { Metadata } from "next";
import { Check, Hash, Plus } from "lucide-react";
import { createTopic, updateTopic } from "@/app/admin/actions";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "إدارة الموضوعات" };

const statusLabels: Record<string, string> = { imported: "مستورد", reviewed: "مراجَع", published: "منشور", hidden: "مخفي" };

export default async function AdminTopicsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const admin = await requireAdmin();
  const { saved } = await searchParams;
  const supabase = createSupabaseAdminClient();
  const { data, error } = supabase ? await supabase.from("topics").select("id,name,slug,description,status,sort_order").order("sort_order").order("name") : { data: null, error: true };

  return (
    <>
      <section className="admin-page-heading"><div><p className="admin-kicker">تصنيف المكتبة</p><h1>الموضوعات</h1><p>أدر الموضوعات التي تساعد الزوار في استكشاف المكتبة.</p></div><span className="admin-total-pill"><Hash aria-hidden="true" size={16} />{data?.length ?? 0} موضوع</span></section>
      {saved ? <p className="admin-success-banner"><Check aria-hidden="true" size={17} />حُفظت التغييرات.</p> : null}
      {error ? <p className="admin-empty-state">تعذر تحميل الموضوعات.</p> : null}
      <section className="admin-topic-grid">{(data ?? []).map((topic) => <form action={updateTopic} className="admin-topic-card" key={topic.id}>
        <input name="id" type="hidden" value={topic.id} />
        <div className="admin-topic-card-heading"><Hash aria-hidden="true" size={17} /><span className={`admin-status-badge status-badge-${topic.status}`}>{statusLabels[topic.status] ?? topic.status}</span></div>
        <label className="admin-field"><span>اسم الموضوع</span><input defaultValue={topic.name} maxLength={160} name="name" required /></label>
        <label className="admin-field"><span>الرابط</span><input defaultValue={topic.slug} dir="ltr" maxLength={160} name="slug" required /></label>
        <label className="admin-field"><span>وصف اختياري</span><textarea defaultValue={topic.description ?? ""} maxLength={2000} name="description" rows={2} /></label>
        {admin.role === "manager" ? <label className="admin-field"><span>الحالة</span><select defaultValue={topic.status} name="status"><option value="imported">مستورد</option><option value="reviewed">مراجَع</option><option value="published">منشور</option><option value="hidden">مخفي</option></select></label> : null}
        <PendingSubmitButton className="admin-button admin-button-secondary" pendingText="جارٍ الحفظ…"><Check aria-hidden="true" size={16} />حفظ الموضوع</PendingSubmitButton>
      </form>)}</section>
      <section className="admin-new-topic">
        <div><p className="admin-kicker">توسيع التصنيف</p><h2>إضافة موضوع</h2><p>استخدم رابطًا قصيرًا وفريدًا بحروف عربية أو لاتينية.</p></div>
        <form action={createTopic} className="admin-new-topic-form">
          <label className="admin-field"><span>اسم الموضوع</span><input maxLength={160} name="name" placeholder="مثال: تاريخ الحضارة" required /></label>
          <label className="admin-field"><span>الرابط المختصر</span><input dir="ltr" maxLength={160} name="slug" pattern="[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*" placeholder="tarikh-alhadara" required /></label>
          <label className="admin-field"><span>وصف مختصر</span><textarea maxLength={2000} name="description" rows={2} /></label>
          {admin.role === "manager" ? <label className="admin-field admin-inline-check"><input name="status" type="checkbox" value="published" /><span>نشر الموضوع فورًا</span></label> : null}
          <PendingSubmitButton className="admin-button admin-button-primary" pendingText="جارٍ الإضافة…"><Plus aria-hidden="true" size={17} />إضافة الموضوع</PendingSubmitButton>
        </form>
      </section>
    </>
  );
}
