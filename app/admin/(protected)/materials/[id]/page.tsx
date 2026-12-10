import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ExternalLink, Save, Tag } from "lucide-react";
import { markMaterialReviewed, publishMaterial, updateMaterial, updateSeriesLessonsStatus } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ThumbnailUploader } from "@/app/admin/(protected)/materials/[id]/thumbnail-uploader";
import { PendingSubmitButton } from "@/components/pending-submit-button";

const statusLabels: Record<string, string> = { imported: "مستورد", reviewed: "مراجَع", published: "منشور", hidden: "مخفي" };

export default async function AdminMaterialEditorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const admin = await requireAdmin();
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const supabase = createSupabaseAdminClient();
  if (!supabase || !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: material, error } = await supabase.from("materials")
    .select("id,slug,title,kind,status,short_description,description,source_url,youtube_playlist_id,thumbnail_url,lessons(id,title,status,sort_order)")
    .eq("id", id)
    .maybeSingle();
  if (error || !material) notFound();
  const lessons = [...(material.lessons ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const [{ data: topics }, { data: currentTopics }] = await Promise.all([
    supabase.from("topics").select("id,name,status").order("name"),
    supabase.from("material_topics").select("topic_id").eq("material_id", id),
  ]);
  const selectedTopicIds = new Set((currentTopics ?? []).map((topic) => topic.topic_id));

  return (
    <>
      <Link className="admin-back-link" href="/admin/materials"><ArrowRight aria-hidden="true" size={17} />العودة إلى المحتوى</Link>
      <section className="admin-page-heading admin-editor-heading">
        <div><p className="admin-kicker">{material.kind === "series" ? "تحرير السلسلة" : "تحرير المادة"}</p><h1>{material.title}</h1><p>حالة المحتوى: <span className={`admin-status-badge status-badge-${material.status}`}>{statusLabels[material.status] ?? material.status}</span></p></div>
        {material.source_url ? <a className="admin-external-link" href={material.source_url} rel="noreferrer" target="_blank">فتح المصدر <ExternalLink aria-hidden="true" size={15} /></a> : null}
      </section>

      {search.saved === "1" ? <p aria-live="polite" className="admin-success-banner"><Check aria-hidden="true" size={17} />حُفظت التغييرات.</p> : null}
      <ThumbnailUploader currentUrl={material.thumbnail_url} materialId={material.id} />
      <form action={updateMaterial} className="admin-editor-form">
        <input name="id" type="hidden" value={material.id} />
        <label className="admin-field"><span>العنوان</span><input defaultValue={material.title} maxLength={240} name="title" required /></label>
        <label className="admin-field"><span>وصف مختصر</span><textarea defaultValue={material.short_description ?? ""} maxLength={600} name="short_description" rows={3} /></label>
        <label className="admin-field"><span>الوصف الكامل</span><textarea defaultValue={material.description ?? ""} maxLength={12000} name="description" rows={7} /></label>
        <label className="admin-field admin-readonly-field"><span>الرابط الثابت</span><input dir="ltr" readOnly value={material.slug} /></label>
        <fieldset className="admin-topic-picker"><legend><Tag aria-hidden="true" size={16} /> الموضوعات المرتبطة</legend><div>{(topics ?? []).map((topic) => <label className="admin-topic-option" key={topic.id}><input defaultChecked={selectedTopicIds.has(topic.id)} name="topic_id" type="checkbox" value={topic.id} /><span>{topic.name}</span><small>{topic.status === "published" ? "منشور" : "داخلي"}</small></label>)}</div></fieldset>
        {admin.role === "manager" ? <label className="admin-field"><span>حالة النشر</span><select defaultValue={material.status} name="status"><option value="imported">مستورد</option><option value="reviewed">مراجَع</option><option value="published">منشور</option><option value="hidden">مخفي</option></select></label> : null}
        <div className="admin-form-actions">
          <PendingSubmitButton className="admin-button admin-button-primary" pendingText="جارٍ حفظ التغييرات…"><Save aria-hidden="true" size={17} />حفظ التغييرات</PendingSubmitButton>
          {admin.role === "editor" && material.status !== "reviewed" ? <PendingSubmitButton className="admin-button admin-button-secondary" formAction={markMaterialReviewed} pendingText="جارٍ اعتماد المراجعة…"><Check aria-hidden="true" size={17} />اعتماد المراجعة</PendingSubmitButton> : null}
          {admin.role === "manager" && material.status !== "published" ? <PendingSubmitButton className="admin-button admin-button-secondary" formAction={publishMaterial} pendingText="جارٍ النشر…"><Check aria-hidden="true" size={17} />نشر المادة</PendingSubmitButton> : null}
        </div>
      </form>

      {material.kind === "series" ? <section className="admin-lessons-section"><div className="admin-section-heading"><div><p className="admin-kicker">محتوى السلسلة</p><h2>الحلقات <small>{lessons.length}</small></h2></div></div>
        {admin.role === "manager" ? <form action={updateSeriesLessonsStatus} className="admin-bulk-actions"><input name="series_id" type="hidden" value={material.id} /><span>إجراء جماعي على جميع الحلقات</span><PendingSubmitButton className="admin-button admin-button-secondary" name="status" pendingText="جارٍ النشر…" value="published">نشر كل الحلقات</PendingSubmitButton><PendingSubmitButton className="admin-button admin-button-quiet" name="status" pendingText="جارٍ التحديث…" value="hidden">إخفاء الكل</PendingSubmitButton></form> : null}
        <ol className="admin-lesson-list">{lessons.map((lesson) => <li key={lesson.id}><span className="admin-lesson-number">{lesson.sort_order + 1}</span><Link href={`/admin/materials/${id}/lessons/${lesson.id}`}>{lesson.title}</Link><span className={`admin-status-badge status-badge-${lesson.status}`}>{statusLabels[lesson.status] ?? lesson.status}</span></li>)}</ol></section> : null}
    </>
  );
}
