import Link from "next/link";
import { ArrowDownToLine, ArrowLeft, BookOpenText, CircleCheck, Clock3, EyeOff, FileStack, Sparkles } from "lucide-react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/auth";

const statusLabels: Record<string, string> = {
  imported: "مستورد",
  reviewed: "مراجَع",
  published: "منشور",
  hidden: "مخفي",
};

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const supabase = createSupabaseAdminClient();
  const [materials, lessons, imported, reviewed, published, hidden, latest] = supabase
    ? await Promise.all([
        supabase.from("materials").select("id", { count: "exact", head: true }),
        supabase.from("lessons").select("id", { count: "exact", head: true }),
        supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "imported"),
        supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "reviewed"),
        supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("materials").select("id", { count: "exact", head: true }).eq("status", "hidden"),
        supabase.from("materials").select("id,title,kind,status,updated_at").order("updated_at", { ascending: false }).limit(6),
      ])
    : [null, null, null, null, null, null, null];

  const cards = [
    { label: "إجمالي المواد", value: materials?.count ?? "—", icon: FileStack, tone: "green" },
    { label: "المحاضرات", value: lessons?.count ?? "—", icon: BookOpenText, tone: "cyan" },
    { label: "بانتظار المراجعة", value: imported?.count ?? "—", icon: Clock3, tone: "amber" },
    { label: "منشور", value: published?.count ?? "—", icon: CircleCheck, tone: "violet" },
  ];

  return (
    <>
      <section className="admin-welcome">
        <div>
          <p className="admin-kicker"><Sparkles aria-hidden="true" size={15} /> مساحة الإدارة</p>
          <h1>صباح المحتوى، {admin.role === "manager" ? "يا مدير" : "يا محرر"}</h1>
          <p>كل ما تحتاجه لمراجعة مكتبة منهاج وترتيب نشرها في مكان واحد.</p>
        </div>
        <div className="admin-welcome-actions"><Link className="admin-button admin-button-primary" href="/admin/materials">استعرض المحتوى <ArrowLeft aria-hidden="true" size={17} /></Link>{admin.role === "manager" ? <Link className="admin-button admin-button-hero-secondary" href="/admin/import"><ArrowDownToLine aria-hidden="true" size={16} />استيراد سلسلة</Link> : null}</div>
      </section>

      <section aria-label="ملخص المحتوى" className="admin-stats-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article className={`admin-stat-card admin-stat-${tone}`} key={label}>
            <span className="admin-stat-icon"><Icon aria-hidden="true" size={19} /></span>
            <span className="admin-stat-label">{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="admin-status-strip" aria-label="تفصيل حالات المواد">
        <span><i className="status-dot status-imported" />مستورد <b>{imported?.count ?? "—"}</b></span>
        <span><i className="status-dot status-reviewed" />مراجَع <b>{reviewed?.count ?? "—"}</b></span>
        <span><i className="status-dot status-published" />منشور <b>{published?.count ?? "—"}</b></span>
        <span><i className="status-dot status-hidden" />مخفي <b>{hidden?.count ?? "—"}</b></span>
        <EyeOff aria-hidden="true" className="admin-status-watermark" size={64} />
      </section>

      <section className="admin-recent-section">
        <div className="admin-section-heading">
          <div><p className="admin-kicker">آخر ما أضيف</p><h2>المحتوى الأخير</h2></div>
          <Link className="admin-text-link" href="/admin/materials">عرض المكتبة <ArrowLeft aria-hidden="true" size={15} /></Link>
        </div>
        <div className="admin-recent-list">
          {(latest?.data ?? []).map((item) => (
            <Link className="admin-recent-row" href={`/admin/materials/${item.id}`} key={item.id}>
              <span className="admin-recent-icon"><BookOpenText aria-hidden="true" size={18} /></span>
              <span className="admin-recent-copy"><strong>{item.title}</strong><small>{item.kind === "series" ? "سلسلة" : "مادة"}</small></span>
              <span className={`admin-status-badge status-badge-${item.status}`}>{statusLabels[item.status] ?? item.status}</span>
              <ArrowLeft aria-hidden="true" className="admin-recent-arrow" size={17} />
            </Link>
          ))}
          {!latest?.data?.length ? <p className="admin-empty-state">ستظهر هنا أحدث المواد التي تضيفها.</p> : null}
        </div>
      </section>
    </>
  );
}
