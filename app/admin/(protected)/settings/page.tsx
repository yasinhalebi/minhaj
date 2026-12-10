import type { Metadata } from "next";
import { Check, Save, Settings2 } from "lucide-react";
import { updateSiteSettings } from "@/app/admin/actions";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { requireAdmin } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "إعدادات الموقع" };

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { saved } = await searchParams;
  const supabase = createSupabaseAdminClient();
  const { data } = supabase ? await supabase.from("site_settings").select("key,value").in("key", ["site_name", "site_tagline"]) : { data: [] };
  const values = Object.fromEntries((data ?? []).map((entry) => [entry.key, entry.value]));
  const siteName = typeof values.site_name === "string" ? values.site_name : "منهاج";
  const tagline = typeof values.site_tagline === "string" ? values.site_tagline : "رسالتي إحياء منهاج النبوة";

  return (
    <>
      <section className="admin-page-heading"><div><p className="admin-kicker">هوية الموقع</p><h1>الإعدادات</h1><p>تظهر هذه القيم في واجهة الموقع العامة.</p></div><span className="admin-total-pill"><Settings2 aria-hidden="true" size={16} />مدير فقط</span></section>
      {saved ? <p className="admin-success-banner"><Check aria-hidden="true" size={17} />حُفظت إعدادات الموقع.</p> : null}
      <form action={updateSiteSettings} className="admin-editor-form admin-settings-form">
        <label className="admin-field"><span>اسم الموقع</span><input defaultValue={siteName} maxLength={120} name="site_name" required /></label>
        <label className="admin-field"><span>الشعار النصي</span><input defaultValue={tagline} maxLength={240} name="site_tagline" required /></label>
        <PendingSubmitButton className="admin-button admin-button-primary" pendingText="جارٍ حفظ الإعدادات…"><Save aria-hidden="true" size={17} />حفظ الإعدادات</PendingSubmitButton>
      </form>
    </>
  );
}
