"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function AdminLoginForm({ accessError = false }: { accessError?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(accessError ? "هذا الحساب غير مخوّل لدخول لوحة الإدارة." : "");
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setError("");
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("إعدادات تسجيل الدخول غير مكتملة. تحقق من إعدادات Supabase.");
        return;
      }

      const email = String(formData.get("email") ?? "").trim();
      const password = String(formData.get("password") ?? "");
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError("تعذر تسجيل الدخول بهذه البيانات.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="admin-login-form">
      <label className="admin-field">
        <span>البريد الإلكتروني</span>
        <span className="admin-input-wrap">
          <Mail aria-hidden="true" size={18} />
          <input autoComplete="username" dir="ltr" name="email" placeholder="name@example.com" required type="email" />
        </span>
      </label>
      <label className="admin-field">
        <span>كلمة المرور</span>
        <span className="admin-input-wrap">
          <LockKeyhole aria-hidden="true" size={18} />
          <input autoComplete="current-password" dir="ltr" name="password" placeholder="••••••••••" required type={showPassword ? "text" : "password"} />
          <button aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} className="admin-password-toggle" onClick={() => setShowPassword(!showPassword)} type="button">
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </label>
      {error ? <p aria-live="polite" className="admin-form-error">{error}</p> : null}
      <button className="admin-button admin-button-primary admin-login-submit" disabled={pending} type="submit">
        <span>{pending ? "جارٍ التحقق…" : "دخول آمن"}</span>
        <ArrowLeft aria-hidden="true" size={18} />
      </button>
      <Link className="admin-forgot-link" href="/admin/forgot-password">نسيت كلمة المرور؟</Link>
    </form>
  );
}
