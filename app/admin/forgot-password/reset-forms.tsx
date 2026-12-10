"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, KeyRound, LoaderCircle, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function submit(formData: FormData) {
    startTransition(async () => {
      setMessage("");
      setError("");
      const supabase = createSupabaseBrowserClient();
      if (!supabase) { setError("إعدادات Supabase غير مكتملة."); return; }
      const email = String(formData.get("email") ?? "").trim();
      const redirectTo = `${window.location.origin}/admin/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (resetError) { setError("تعذر إرسال الطلب الآن. حاول لاحقًا."); return; }
      setMessage("إذا كان هذا البريد مرتبطًا بحساب، ستصلك رسالة برابط تعيين كلمة مرور جديدة.");
    });
  }

  return <form action={submit} className="admin-login-form">
    <label className="admin-field"><span>البريد الإلكتروني</span><span className="admin-input-wrap"><Mail aria-hidden="true" size={18} /><input autoComplete="email" dir="ltr" name="email" placeholder="name@example.com" required type="email" /></span></label>
    {error ? <p aria-live="polite" className="admin-form-error">{error}</p> : null}
    {message ? <p aria-live="polite" className="admin-success-banner"><Check aria-hidden="true" size={17} />{message}</p> : null}
    <button className="admin-button admin-button-primary admin-login-submit" disabled={pending} type="submit">{pending ? <LoaderCircle className="admin-spinner" size={17} /> : <ArrowLeft size={17} />}إرسال رابط الاستعادة</button>
  </form>;
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setError("إعدادات Supabase غير مكتملة."); return; }
    let alive = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (alive && (event === "PASSWORD_RECOVERY" || session)) setReady(true);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (alive && data.session) setReady(true);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  function submit(formData: FormData) {
    startTransition(async () => {
      setError(""); setMessage("");
      const password = String(formData.get("password") ?? "");
      const confirm = String(formData.get("confirm") ?? "");
      if (password.length < 10) { setError("اجعل كلمة المرور 10 أحرف على الأقل."); return; }
      if (password !== confirm) { setError("كلمتا المرور غير متطابقتين."); return; }
      const supabase = createSupabaseBrowserClient();
      if (!supabase) { setError("إعدادات Supabase غير مكتملة."); return; }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) { setError("تعذر تحديث كلمة المرور. تأكد من صلاحية رابط الاستعادة."); return; }
      setMessage("تم تحديث كلمة المرور. جارٍ فتح لوحة الإدارة…");
      window.setTimeout(() => { router.replace("/admin"); router.refresh(); }, 700);
    });
  }

  if (!ready) return <div className="admin-reset-wait">{error || "نتحقق من رابط الاستعادة…"}{error ? <Link href="/admin/forgot-password">اطلب رابطًا جديدًا</Link> : <LoaderCircle className="admin-spinner" size={18} />}</div>;

  return <form action={submit} className="admin-login-form">
    <label className="admin-field"><span>كلمة المرور الجديدة</span><span className="admin-input-wrap"><KeyRound aria-hidden="true" size={18} /><input autoComplete="new-password" dir="ltr" minLength={10} name="password" placeholder="10 أحرف على الأقل" required type={showPassword ? "text" : "password"} /><button aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} className="admin-password-toggle" onClick={() => setShowPassword(!showPassword)} type="button">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
    <label className="admin-field"><span>تأكيد كلمة المرور</span><span className="admin-input-wrap"><KeyRound aria-hidden="true" size={18} /><input autoComplete="new-password" dir="ltr" minLength={10} name="confirm" placeholder="أعد كتابة كلمة المرور" required type={showPassword ? "text" : "password"} /></span></label>
    {error ? <p aria-live="polite" className="admin-form-error">{error}</p> : null}
    {message ? <p aria-live="polite" className="admin-success-banner"><Check aria-hidden="true" size={17} />{message}</p> : null}
    <button className="admin-button admin-button-primary admin-login-submit" disabled={pending} type="submit">{pending ? <LoaderCircle className="admin-spinner" size={17} /> : <ArrowLeft size={17} />}حفظ كلمة المرور</button>
  </form>;
}
