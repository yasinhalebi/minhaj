import type { Metadata } from "next";
import { Check, MailPlus, Shield, UserRound } from "lucide-react";
import { inviteAdmin, updateAdminMembership } from "@/app/admin/actions";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { requireManager } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "إدارة المشرفين" };

export default async function AdminManagersPage({ searchParams }: { searchParams: Promise<{ saved?: string; invited?: string }> }) {
  const actor = await requireManager();
  const { saved, invited } = await searchParams;
  const supabase = createSupabaseAdminClient();
  const { data: memberships, error } = supabase ? await supabase.from("admins").select("user_id,admin_role,is_active,created_at").order("created_at") : { data: null, error: true };
  const users = await Promise.all((memberships ?? []).map(async (membership) => {
    const { data } = await supabase!.auth.admin.getUserById(membership.user_id);
    return { ...membership, email: data.user?.email ?? "حساب بلا بريد ظاهر" };
  }));

  return (
    <>
      <section className="admin-page-heading"><div><p className="admin-kicker">الوصول والصلاحيات</p><h1>المشرفون</h1><p>أضف محررين، وراجع صلاحيات الحسابات المفعّلة.</p></div><span className="admin-total-pill"><Shield aria-hidden="true" size={16} />للمدير فقط</span></section>
      {saved ? <p className="admin-success-banner"><Check aria-hidden="true" size={17} />حُفظت الصلاحيات.</p> : null}
      {invited ? <p className="admin-success-banner"><MailPlus aria-hidden="true" size={17} />أُرسلت دعوة المحرر وأُضيفت صلاحيته.</p> : null}
      {error ? <p className="admin-empty-state">تعذر تحميل قائمة المشرفين.</p> : null}
      <section className="admin-staff-list">{users.map((user) => <article className="admin-staff-row" key={user.user_id}>
        <span className="admin-staff-avatar"><UserRound aria-hidden="true" size={18} /></span>
        <span className="admin-staff-copy"><strong>{user.email}</strong><small>{user.user_id === actor.userId ? "حسابك" : "مشرف منهاج"}</small></span>
        <form action={updateAdminMembership} className="admin-staff-controls">
          <input name="user_id" type="hidden" value={user.user_id} />
          <input name="is_active" type="hidden" value={String(user.is_active)} />
          <select aria-label="دور المشرف" defaultValue={user.admin_role} disabled={user.user_id === actor.userId} name="admin_role"><option value="manager">مدير</option><option value="editor">محرر</option></select>
          <PendingSubmitButton className="admin-button admin-button-secondary" disabled={user.user_id === actor.userId} pendingText="جارٍ الحفظ…">حفظ الدور</PendingSubmitButton>
        </form>
        <span className={`admin-status-badge ${user.is_active ? "status-badge-published" : "status-badge-hidden"}`}>{user.is_active ? "نشط" : "معطّل"}</span>
        <form action={updateAdminMembership} className="admin-staff-toggle"><input name="user_id" type="hidden" value={user.user_id} /><input name="admin_role" type="hidden" value={user.admin_role} /><input name="is_active" type="hidden" value={String(!user.is_active)} /><PendingSubmitButton className={`admin-button ${user.is_active ? "admin-button-quiet" : "admin-button-secondary"}`} disabled={user.user_id === actor.userId} pendingText="جارٍ التحديث…">{user.is_active ? "تعطيل" : "تفعيل"}</PendingSubmitButton></form>
      </article>)}</section>

      <section className="admin-invite-panel">
        <div><span className="admin-invite-icon"><MailPlus aria-hidden="true" size={20} /></span><div><p className="admin-kicker">توسيع الفريق</p><h2>دعوة محرر جديد</h2><p>سيرسل Supabase رسالة دعوة إلى البريد المدخل.</p></div></div>
        <form action={inviteAdmin} className="admin-invite-form"><label className="admin-field"><span>البريد الإلكتروني</span><input autoComplete="off" dir="ltr" maxLength={254} name="email" placeholder="editor@example.com" required type="email" /></label><PendingSubmitButton className="admin-button admin-button-primary" pendingText="جارٍ إرسال الدعوة…"><MailPlus aria-hidden="true" size={16} />إرسال الدعوة</PendingSubmitButton></form>
      </section>
    </>
  );
}
