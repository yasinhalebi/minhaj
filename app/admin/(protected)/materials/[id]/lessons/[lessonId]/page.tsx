import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ExternalLink, Save } from "lucide-react";
import { markLessonReviewed, updateLesson } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const statusLabels: Record<string, string> = { imported: "مستورد", reviewed: "مراجَع", published: "منشور", hidden: "مخفي" };

export default async function AdminLessonEditorPage({ params, searchParams }: { params: Promise<{ id: string; lessonId: string }>; searchParams: Promise<{ saved?: string }> }) {
  const admin = await requireAdmin();
  const [{ id: seriesId, lessonId }, search] = await Promise.all([params, searchParams]);
  const supabase = createSupabaseAdminClient();
  if (!supabase || !/^[0-9a-f-]{36}$/i.test(seriesId) || !/^[0-9a-f-]{36}$/i.test(lessonId)) notFound();

  const [{ data: lesson }, { data: series }] = await Promise.all([
    supabase.from("lessons").select("id,series_id,title,description,summary,youtube_url,youtube_video_id,duration_seconds,status,sort_order,thumbnail_url").eq("id", lessonId).eq("series_id", seriesId).maybeSingle(),
    supabase.from("materials").select("id,title").eq("id", seriesId).maybeSingle(),
  ]);
  if (!lesson || !series) notFound();

  return (
    <>
      <Link className="admin-back-link" href={`/admin/materials/${seriesId}`}><ArrowRight aria-hidden="true" size={17} />العودة إلى {series.title}</Link>
      <section className="admin-page-heading admin-editor-heading"><div><p className="admin-kicker">تحرير الحلقة · {lesson.sort_order + 1}</p><h1>{lesson.title}</h1><p>حالة المحتوى: <span className={`admin-status-badge status-badge-${lesson.status}`}>{statusLabels[lesson.status] ?? lesson.status}</span></p></div>{lesson.youtube_url ? <a className="admin-external-link" href={lesson.youtube_url} rel="noreferrer" target="_blank">فتح على YouTube <ExternalLink aria-hidden="true" size={15} /></a> : null}</section>
      {search.saved === "1" ? <p className="admin-success-banner"><Check aria-hidden="true" size={17} />حُفظت التغييرات.</p> : null}
      {lesson.thumbnail_url ? <div className="admin-lesson-cover"><img alt="" src={lesson.thumbnail_url} /><span>{lesson.duration_seconds ? `${Math.floor(lesson.duration_seconds / 60)} دقيقة` : "مدة غير متاحة"}</span></div> : null}
      <form action={updateLesson} className="admin-editor-form">
        <input name="id" type="hidden" value={lesson.id} /><input name="series_id" type="hidden" value={seriesId} />
        <label className="admin-field"><span>عنوان الحلقة</span><input defaultValue={lesson.title} maxLength={240} name="title" required /></label>
        <label className="admin-field"><span>وصف الحلقة</span><textarea defaultValue={lesson.description ?? ""} maxLength={12000} name="description" rows={5} /></label>
        <label className="admin-field"><span>ملخص الحلقة</span><textarea defaultValue={lesson.summary ?? ""} maxLength={12000} name="summary" rows={8} /></label>
        <label className="admin-field admin-readonly-field"><span>معرّف YouTube</span><input dir="ltr" readOnly value={lesson.youtube_video_id} /></label>
        {admin.role === "manager" ? <label className="admin-field"><span>حالة النشر</span><select defaultValue={lesson.status} name="status"><option value="imported">مستورد</option><option value="reviewed">مراجَع</option><option value="published">منشور</option><option value="hidden">مخفي</option></select></label> : null}
        <div className="admin-form-actions"><PendingSubmitButton className="admin-button admin-button-primary" pendingText="جارٍ حفظ التغييرات…"><Save aria-hidden="true" size={17} />حفظ التغييرات</PendingSubmitButton>{admin.role === "editor" && lesson.status !== "reviewed" ? <PendingSubmitButton className="admin-button admin-button-secondary" formAction={markLessonReviewed} pendingText="جارٍ اعتماد المراجعة…"><Check aria-hidden="true" size={17} />اعتماد المراجعة</PendingSubmitButton> : null}</div>
      </form>
    </>
  );
}
