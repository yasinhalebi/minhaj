"use client";

import { useState, useTransition } from "react";
import { Check, ImagePlus, Upload } from "lucide-react";
import { saveMaterialThumbnail } from "@/app/admin/actions";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { LoadingDots } from "@/components/loading-dots";

const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const maxBytes = 10 * 1024 * 1024;

export function ThumbnailUploader({ materialId, currentUrl }: { materialId: string; currentUrl: string | null }) {
  const [preview, setPreview] = useState(currentUrl);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function upload(formData: FormData) {
    startTransition(async () => {
      setMessage("");
      setError("");
      const file = formData.get("thumbnail");
      if (!(file instanceof File) || file.size === 0) { setError("اختر صورة أولًا."); return; }
      if (!acceptedTypes.has(file.type)) { setError("الصيغ المدعومة: JPEG وPNG وWebP وAVIF."); return; }
      if (file.size > maxBytes) { setError("حجم الصورة يجب ألا يتجاوز 10 ميغابايت."); return; }

      const supabase = createSupabaseBrowserClient();
      if (!supabase) { setError("إعدادات Supabase غير مكتملة."); return; }
      const assetPath = `materials/${materialId}/cover`;
      const { error: uploadError } = await supabase.storage.from("site-assets").upload(assetPath, file, {
        cacheControl: "60",
        contentType: file.type,
        upsert: true,
      });
      if (uploadError) { setError("تعذر رفع الصورة. تأكد من تسجيل الدخول وحالة حساب المشرف."); return; }

      const result = await saveMaterialThumbnail(materialId, assetPath);
      if (!result.ok || !result.url) { setError(result.message); return; }
      setPreview(`${result.url}?updated=${Date.now()}`);
      setMessage(result.message);
    });
  }

  return (
    <section className="admin-thumbnail-panel">
      <div className="admin-thumbnail-heading"><span className="admin-thumbnail-icon"><ImagePlus aria-hidden="true" size={18} /></span><div><strong>صورة الغلاف</strong><small>JPEG أو PNG أو WebP أو AVIF · حتى 10 ميغابايت</small></div></div>
      <div className="admin-thumbnail-content">
        <div className="admin-thumbnail-preview">{preview ? <img alt="معاينة غلاف المادة" src={preview} /> : <span><ImagePlus aria-hidden="true" size={25} />لا توجد صورة</span>}</div>
        <form action={upload} className="admin-thumbnail-form">
          <label className="admin-field"><span>اختر صورة جديدة</span><input accept="image/jpeg,image/png,image/webp,image/avif" name="thumbnail" required type="file" /></label>
          <button className="admin-button admin-button-primary" disabled={pending} type="submit">{pending ? <LoadingDots /> : <Upload aria-hidden="true" size={17} />}{pending ? "جارٍ الرفع…" : "رفع وتحديث الغلاف"}</button>
          {error ? <p aria-live="polite" className="admin-form-error">{error}</p> : null}
          {message ? <p aria-live="polite" className="admin-upload-success"><Check aria-hidden="true" size={16} />{message}</p> : null}
        </form>
      </div>
    </section>
  );
}
