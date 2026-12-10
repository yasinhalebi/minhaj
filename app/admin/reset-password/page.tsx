import type { Metadata } from "next";
import { KeyRound, ShieldCheck } from "lucide-react";
import { ResetPasswordForm } from "@/app/admin/forgot-password/reset-forms";

export const metadata: Metadata = { title: "تعيين كلمة مرور جديدة", robots: { index: false, follow: false } };
export const instant = false;

export default function ResetPasswordPage() {
  return (
    <main className="admin-login-page">
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-one" />
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-two" />
      <section className="admin-login-card">
        <div className="admin-login-brand"><div aria-hidden="true" className="admin-login-mark"><KeyRound size={22} /></div><span>مِنهاج <small>تأمين الحساب</small></span></div>
        <p className="admin-kicker"><span /> رابط استعادة صالح</p>
        <h1>اختر كلمة مرور جديدة</h1>
        <p className="admin-login-lede">استخدم كلمة مرور قوية لا تستخدمها في خدمة أخرى.</p>
        <ResetPasswordForm />
        <p className="admin-login-note"><ShieldCheck aria-hidden="true" size={15} />إذا انتهت صلاحية الرابط، اطلب رابط استعادة جديدًا.</p>
      </section>
      <p className="admin-login-footer">منهاج <span>·</span> معرفةٌ تُرتّب الطريق</p>
    </main>
  );
}
