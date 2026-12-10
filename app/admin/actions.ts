"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireManager } from "@/lib/admin/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { importYouTubePlaylist, previewYouTubePlaylist, type PlaylistPreview } from "@/lib/youtube/admin-import";

const statuses = ["imported", "reviewed", "published", "hidden"] as const;

function readText(formData: FormData, name: string, maxLength: number) {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength) return null;
  return trimmed;
}

export async function updateMaterial(formData: FormData) {
  const admin = await requireAdmin();
  const client = createSupabaseAdminClient();
  if (!client) throw new Error("Supabase is not configured.");

  const id = readText(formData, "id", 64);
  const title = readText(formData, "title", 240);
  const shortDescription = readText(formData, "short_description", 600);
  const description = readText(formData, "description", 12000);
  const topicIds = [...new Set(formData.getAll("topic_id").filter((value): value is string => typeof value === "string"))];
  if (!id || !/^[0-9a-f-]{36}$/i.test(id) || !title) throw new Error("بيانات المادة غير صالحة.");
  if (topicIds.length > 30 || topicIds.some((topicId) => !/^[0-9a-f-]{36}$/i.test(topicId))) throw new Error("قائمة الموضوعات غير صالحة.");

  const update: { title: string; short_description: string | null; description: string | null; status?: (typeof statuses)[number] } = {
    title,
    short_description: shortDescription || null,
    description: description || null,
  };

  if (admin.role === "manager") {
    const status = readText(formData, "status", 16);
    if (status) {
      if (!statuses.includes(status as (typeof statuses)[number])) throw new Error("حالة المحتوى غير صالحة.");
      update.status = status as (typeof statuses)[number];
    }
  }

  const { error } = await client.from("materials").update(update).eq("id", id);
  if (error) throw new Error("تعذر حفظ المادة. تحقق من البيانات ثم أعد المحاولة.");

  const { data: currentTopics, error: currentTopicsError } = await client.from("material_topics").select("topic_id").eq("material_id", id);
  if (currentTopicsError) throw new Error("حُفظت بيانات المادة، لكن تعذر قراءة موضوعاتها.");
  if (topicIds.length) {
    const { data: validTopics, error: validTopicsError } = await client.from("topics").select("id").in("id", topicIds);
    if (validTopicsError || validTopics?.length !== topicIds.length) throw new Error("تتضمن القائمة موضوعًا غير موجود.");
  }
  const currentIds = (currentTopics ?? []).map((topic) => topic.topic_id);
  const removed = currentIds.filter((topicId) => !topicIds.includes(topicId));
  const added = topicIds.filter((topicId) => !currentIds.includes(topicId));
  if (removed.length) {
    const { error: removeError } = await client.from("material_topics").delete().eq("material_id", id).in("topic_id", removed);
    if (removeError) throw new Error("حُفظت بيانات المادة، لكن تعذر تحديث الموضوعات المرتبطة.");
  }
  if (added.length) {
    const { error: addError } = await client.from("material_topics").insert(added.map((topic_id) => ({ material_id: id, topic_id })));
    if (addError) throw new Error("حُفظت بيانات المادة، لكن تعذر ربط الموضوعات الجديدة.");
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/materials");
  revalidatePath(`/admin/materials/${id}`);
  redirect(`/admin/materials/${id}?saved=1`);
}

export async function saveMaterialThumbnail(materialId: string, assetPath: string) {
  await requireAdmin();
  const client = createSupabaseAdminClient();
  if (!client || !/^[0-9a-f-]{36}$/i.test(materialId) || assetPath !== `materials/${materialId}/cover`) {
    return { ok: false, message: "تعذر اعتماد مسار الصورة." };
  }

  const { data: files, error: listError } = await client.storage.from("site-assets").list(`materials/${materialId}`, { limit: 20, search: "cover" });
  if (listError || !files?.some((file) => file.name === "cover" && ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(String(file.metadata?.mimetype)))) {
    return { ok: false, message: "لم نعثر على صورة صالحة في مساحة الملفات." };
  }

  const { data: publicAsset } = client.storage.from("site-assets").getPublicUrl(assetPath);
  const { error } = await client.from("materials").update({ thumbnail_url: publicAsset.publicUrl }).eq("id", materialId);
  if (error) return { ok: false, message: "رُفعت الصورة لكن تعذر ربطها بالمادة." };
  revalidatePath("/", "layout");
  revalidatePath(`/admin/materials/${materialId}`);
  return { ok: true, url: publicAsset.publicUrl, message: "تم تحديث صورة الغلاف." };
}

export async function markMaterialReviewed(formData: FormData) {
  await requireAdmin();
  const client = createSupabaseAdminClient();
  const id = readText(formData, "id", 64);
  if (!client || !id || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("تعذر تحديد المادة.");

  const { error } = await client.from("materials").update({ status: "reviewed" }).eq("id", id);
  if (error) throw new Error("تعذر تحديث حالة المادة.");
  revalidatePath("/", "layout");
  revalidatePath("/admin/materials");
  revalidatePath(`/admin/materials/${id}`);
  redirect(`/admin/materials/${id}?saved=1`);
}

export async function publishMaterial(formData: FormData) {
  await requireManager();
  const client = createSupabaseAdminClient();
  const id = readText(formData, "id", 64);
  if (!client || !id || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("تعذر تحديد المادة.");
  const { error } = await client.from("materials").update({ status: "published" }).eq("id", id);
  if (error) throw new Error("تعذر نشر المادة.");
  revalidatePath("/", "layout");
  revalidatePath("/admin/materials");
  revalidatePath(`/admin/materials/${id}`);
  redirect(`/admin/materials/${id}?saved=1`);
}

export async function updateLesson(formData: FormData) {
  const admin = await requireAdmin();
  const client = createSupabaseAdminClient();
  const id = readText(formData, "id", 64);
  const seriesId = readText(formData, "series_id", 64);
  const title = readText(formData, "title", 240);
  const description = readText(formData, "description", 12000);
  const summary = readText(formData, "summary", 12000);
  if (!client || !id || !seriesId || !title || !/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(seriesId)) throw new Error("بيانات الحلقة غير صالحة.");
  const update: { title: string; description: string | null; summary: string | null; status?: (typeof statuses)[number] } = {
    title,
    description: description || null,
    summary: summary || null,
  };
  if (admin.role === "manager") {
    const status = readText(formData, "status", 16);
    if (status) {
      if (!statuses.includes(status as (typeof statuses)[number])) throw new Error("حالة الحلقة غير صالحة.");
      update.status = status as (typeof statuses)[number];
    }
  }
  const { error } = await client.from("lessons").update(update).eq("id", id).eq("series_id", seriesId);
  if (error) throw new Error("تعذر حفظ الحلقة.");
  revalidatePath("/", "layout");
  revalidatePath(`/admin/materials/${seriesId}`);
  revalidatePath(`/admin/materials/${seriesId}/lessons/${id}`);
  redirect(`/admin/materials/${seriesId}/lessons/${id}?saved=1`);
}

export async function markLessonReviewed(formData: FormData) {
  await requireAdmin();
  const client = createSupabaseAdminClient();
  const id = readText(formData, "id", 64);
  const seriesId = readText(formData, "series_id", 64);
  if (!client || !id || !seriesId || !/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(seriesId)) throw new Error("تعذر تحديد الحلقة.");
  const { error } = await client.from("lessons").update({ status: "reviewed" }).eq("id", id).eq("series_id", seriesId);
  if (error) throw new Error("تعذر اعتماد مراجعة الحلقة.");
  revalidatePath("/", "layout");
  redirect(`/admin/materials/${seriesId}/lessons/${id}?saved=1`);
}

export async function updateSeriesLessonsStatus(formData: FormData) {
  await requireManager();
  const client = createSupabaseAdminClient();
  const seriesId = readText(formData, "series_id", 64);
  const status = formData.get("status");
  if (!client || !seriesId || !/^[0-9a-f-]{36}$/i.test(seriesId) || (status !== "published" && status !== "hidden")) throw new Error("الطلب غير صالح.");
  const { error } = await client.from("lessons").update({ status }).eq("series_id", seriesId);
  if (error) throw new Error("تعذر تحديث حالات حلقات السلسلة.");
  revalidatePath("/", "layout");
  revalidatePath(`/admin/materials/${seriesId}`);
  redirect(`/admin/materials/${seriesId}?saved=1`);
}

export async function createTopic(formData: FormData) {
  const admin = await requireAdmin();
  const client = createSupabaseAdminClient();
  const name = readText(formData, "name", 160);
  const slug = readText(formData, "slug", 160);
  const description = readText(formData, "description", 2000);
  if (!client || !name || !slug || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)) throw new Error("اسم الموضوع والرابط مطلوبان.");
  const status = admin.role === "manager" && formData.get("status") === "published" ? "published" : "imported";
  const { error } = await client.from("topics").insert({ name, slug, description: description || null, status });
  if (error) throw new Error("تعذر إضافة الموضوع. تحقق من عدم تكرار الرابط.");
  revalidatePath("/topic", "layout");
  revalidatePath("/admin/topics");
  redirect("/admin/topics?saved=1");
}

export async function updateTopic(formData: FormData) {
  const admin = await requireAdmin();
  const client = createSupabaseAdminClient();
  const id = readText(formData, "id", 64);
  const name = readText(formData, "name", 160);
  const slug = readText(formData, "slug", 160);
  const description = readText(formData, "description", 2000);
  if (!client || !id || !/^[0-9a-f-]{36}$/i.test(id) || !name || !slug || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)) throw new Error("بيانات الموضوع غير صالحة.");
  const update: { name: string; slug: string; description: string | null; status?: string } = { name, slug, description: description || null };
  if (admin.role === "manager") {
    const status = formData.get("status");
    if (typeof status === "string" && ["imported", "reviewed", "published", "hidden"].includes(status)) update.status = status;
  } else {
    update.status = "reviewed";
  }
  const { error } = await client.from("topics").update(update).eq("id", id);
  if (error) throw new Error("تعذر حفظ الموضوع. تحقق من عدم تكرار الرابط.");
  revalidatePath("/topic", "layout");
  revalidatePath("/admin/topics");
  redirect("/admin/topics?saved=1");
}

export async function updateSiteSettings(formData: FormData) {
  await requireManager();
  const client = createSupabaseAdminClient();
  const siteName = readText(formData, "site_name", 120);
  const tagline = readText(formData, "site_tagline", 240);
  if (!client || !siteName || !tagline) throw new Error("اسم الموقع والشعار مطلوبان.");
  const { error } = await client.from("site_settings").upsert([
    { key: "site_name", value: siteName },
    { key: "site_tagline", value: tagline },
  ], { onConflict: "key" });
  if (error) throw new Error("تعذر حفظ إعدادات الموقع.");
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function inviteAdmin(formData: FormData) {
  await requireManager();
  const client = createSupabaseAdminClient();
  const email = readText(formData, "email", 254)?.toLowerCase();
  if (!client || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("أدخل بريدًا إلكترونيًا صحيحًا.");

  const redirectTo = process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/admin/login` : undefined;
  const { data, error } = await client.auth.admin.inviteUserByEmail(email, redirectTo ? { redirectTo } : undefined);
  if (error || !data.user) throw new Error("تعذر إرسال دعوة المشرف.");
  const { error: membershipError } = await client.from("admins").upsert({
    user_id: data.user.id,
    admin_role: "editor",
    is_active: true,
  }, { onConflict: "user_id" });
  if (membershipError) throw new Error("أُرسلت الدعوة لكن تعذرت إضافة صلاحية المشرف. أعد المحاولة من إدارة المشرفين.");
  revalidatePath("/admin/admins");
  redirect("/admin/admins?invited=1");
}

export async function updateAdminMembership(formData: FormData) {
  const actor = await requireManager();
  const client = createSupabaseAdminClient();
  const userId = readText(formData, "user_id", 64);
  const role = formData.get("admin_role");
  const active = formData.get("is_active") === "true";
  if (!client || !userId || !/^[0-9a-f-]{36}$/i.test(userId) || (role !== "manager" && role !== "editor")) throw new Error("بيانات المشرف غير صالحة.");

  const { data: current } = await client.from("admins").select("admin_role,is_active").eq("user_id", userId).maybeSingle();
  if (!current) throw new Error("لم يُعثر على حساب المشرف.");
  if (userId === actor.userId && (!active || role !== "manager")) throw new Error("لا يمكنك تعطيل حسابك أو تغيير دورك.");
  if (current.admin_role === "manager" && current.is_active && (!active || role !== "manager")) {
    const { count } = await client.from("admins").select("user_id", { count: "exact", head: true }).eq("admin_role", "manager").eq("is_active", true);
    if ((count ?? 0) <= 1) throw new Error("لا يمكن تعطيل آخر مدير نشط.");
  }

  const { error } = await client.from("admins").update({ admin_role: role, is_active: active }).eq("user_id", userId);
  if (error) throw new Error("تعذر تحديث صلاحيات المشرف.");
  revalidatePath("/admin/admins");
  redirect("/admin/admins?saved=1");
}

export type PlaylistPreviewState = { preview?: PlaylistPreview; message?: string };

export async function previewPlaylistAction(_previous: PlaylistPreviewState, formData: FormData): Promise<PlaylistPreviewState> {
  await requireManager();
  const value = readText(formData, "playlist", 500);
  if (!value) return { message: "ألصق رابط قائمة التشغيل أولًا." };
  try {
    return { preview: await previewYouTubePlaylist(value) };
  } catch (error) {
    return { message: error instanceof Error ? error.message : "تعذرت معاينة القائمة." };
  }
}

export async function importPlaylistAction(formData: FormData) {
  await requireManager();
  const value = readText(formData, "playlist", 500);
  if (!value) return { ok: false, message: "رابط قائمة التشغيل غير موجود." };
  try {
    const result = await importYouTubePlaylist(value);
    revalidatePath("/admin", "layout");
    revalidatePath("/admin/materials");
    return { ok: true, message: `تم استيراد ${result.itemCount} حلقة في «${result.title}» كمسودات.` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "تعذر استيراد القائمة." };
  }
}
