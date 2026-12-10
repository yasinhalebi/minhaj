import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowUpLeft, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/app/admin/login/login-form";
import { getAdminContext } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: "دخول المشرفين",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getAdminContext()) redirect("/admin");
  const { error } = await searchParams;

  return (
    <main className="admin-login-page">
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-one" />
      <div aria-hidden="true" className="admin-login-orb admin-login-orb-two" />
      <a className="admin-login-back" href="/">
        <ArrowUpLeft aria-hidden="true" size={17} />
        <span>العودة إلى الموقع</span>
      </a>
      <section className="admin-login-card">
        <div className="admin-login-brand">
          <div aria-hidden="true" className="admin-login-mark"><ShieldCheck size={23} /></div>
          <span>مِنهاج <small>لوحة الإدارة</small></span>
        </div>
        <p className="admin-kicker"><span /> مساحة خاصة بالمشرفين</p>
        <h1>مرحبًا بعودتك</h1>
        <p className="admin-login-lede">سجّل الدخول لإدارة المحتوى ومتابعة مراجعة السلاسل.</p>
        <AdminLoginForm accessError={error === "access"} />
        <p className="admin-login-note"><ShieldCheck aria-hidden="true" size={15} /> الدخول متاح للمشرفين المفعّلين فقط.</p>
      </section>
      <p className="admin-login-footer">منهاج <span>·</span> معرفةٌ تُرتّب الطريق</p>
    </main>
  );
}
