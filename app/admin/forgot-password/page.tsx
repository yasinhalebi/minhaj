import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { getAdminContext } from "@/lib/admin/auth";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "./reset-forms";

export const metadata: Metadata = { title: "استعادة كلمة المرور", robots: { index: false, follow: false } };
export const instant = false;

export default async function ForgotPasswordPage() {
  if (await getAdminContext()) redirect("/admin");
  return (
    <main className="admin-login-page">
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-one" />
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-two" />
      <section className="admin-login-card">
        <div className="admin-login-brand"><div aria-hidden="true" className="admin-login-mark"><KeyRound size={22} /></div><span>مِنهاج <small>استعادة الحساب</small></span></div>
        <p className="admin-kicker"><span /> استعادة آمنة</p>
        <h1>أعد ضبط كلمة المرور</h1>
        <p className="admin-login-lede">أدخل بريد حساب المشرف وسنرسل رابطًا لتعيين كلمة مرور جديدة.</p>
        <ForgotPasswordForm />
        <Link className="admin-reset-back" href="/admin/login"><ArrowRight aria-hidden="true" size={16} />العودة لتسجيل الدخول</Link>
        <p className="admin-login-note"><ShieldCheck aria-hidden="true" size={15} />لا نعرض ما إذا كان البريد مرتبطًا بحساب.</p>
      </section>
      <p className="admin-login-footer">منهاج <span>·</span> معرفةٌ تُرتّب الطريق</p>
    </main>
  );
}
