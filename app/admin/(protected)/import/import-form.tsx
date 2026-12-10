"use client";

import { useActionState, useState, useTransition } from "react";
import { ArrowDownToLine, Check, Eye, Link2, LoaderCircle, ShieldCheck } from "lucide-react";
import { importPlaylistAction, previewPlaylistAction } from "@/app/admin/actions";

export function PlaylistImportForm() {
  const [preview, previewAction, previewPending] = useActionState(previewPlaylistAction, {});
  const [importMessage, setImportMessage] = useState("");
  const [imported, setImported] = useState(false);
  const [importPending, startImport] = useTransition();

  function apply(formData: FormData) {
    startImport(async () => {
      setImportMessage("");
      const result = await importPlaylistAction(formData);
      setImportMessage(result.message);
      setImported(result.ok);
    });
  }

  return (
    <div className="admin-import-flow">
      <form action={previewAction} className="admin-import-form">
        <label className="admin-field"><span>رابط قائمة التشغيل</span><span className="admin-input-wrap admin-import-input"><Link2 aria-hidden="true" size={18} /><input autoComplete="off" dir="ltr" name="playlist" placeholder="https://www.youtube.com/playlist?list=…" required /></span></label>
        <button className="admin-button admin-button-primary" disabled={previewPending} type="submit">{previewPending ? <LoaderCircle className="admin-spinner" size={17} /> : <Eye aria-hidden="true" size={17} />}معاينة القائمة</button>
      </form>

      {preview.message ? <p aria-live="polite" className="admin-form-error admin-import-error">{preview.message}</p> : null}
      {preview.preview ? <section className="admin-import-preview">
        <div className="admin-import-preview-icon"><Check aria-hidden="true" size={20} /></div>
        <div className="admin-import-preview-copy"><p className="admin-kicker">قائمة صالحة من القناة المعتمدة</p><h2>{preview.preview.title}</h2><p>{preview.preview.itemCount} حلقة ستُزامَن إلى مكتبتك.</p></div>
        <form action={apply} className="admin-import-confirm"><input name="playlist" type="hidden" value={preview.preview.playlistId} /><button className="admin-button admin-button-primary" disabled={importPending || imported} type="submit">{importPending ? <LoaderCircle className="admin-spinner" size={17} /> : <ArrowDownToLine aria-hidden="true" size={17} />}{importPending ? "جارٍ الاستيراد…" : imported ? "اكتمل الاستيراد" : "استيراد كمسودة"}</button></form>
      </section> : null}
      {importMessage ? <p aria-live="polite" className={imported ? "admin-success-banner" : "admin-form-error admin-import-error"}>{imported ? <Check aria-hidden="true" size={17} /> : null}{importMessage}</p> : null}

      <div className="admin-import-policy"><ShieldCheck aria-hidden="true" size={18} /><p><strong>الاستيراد آمن:</strong> تُستورد العناوين وروابط YouTube والصور المصغرة والمدة والترتيب فقط. الوصف والملخص والوسوم تكتبها بعد المراجعة، ولا يُنشر أي محتوى تلقائيًا. تحفظ إعادة المزامنة حالات الدروس التي سبق مراجعتها.</p></div>
    </div>
  );
}
