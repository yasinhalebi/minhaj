import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const CHANNEL_ID = "UC7AbKZa30XPMInZIsViiBOQ";
const API_ROOT = "https://www.googleapis.com/youtube/v3";

export type PlaylistPreview = { playlistId: string; title: string; itemCount: number };

type YouTubeRecord = Record<string, any>;

function requireApiKey() {
  const key = process.env.YOUTUBE_DATA_API_KEY?.trim();
  if (!key) throw new Error("مفتاح YouTube غير مضبوط في بيئة الخادم.");
  return key;
}

function normalizePlaylistId(value: string) {
  try {
    const url = new URL(value);
    const id = url.searchParams.get("list");
    if (id && /^[A-Za-z0-9_-]{10,80}$/.test(id)) return id;
  } catch {
    if (/^[A-Za-z0-9_-]{10,80}$/.test(value.trim())) return value.trim();
  }
  throw new Error("ألصق رابط قائمة تشغيل صحيحًا من YouTube.");
}

async function youtube(endpoint: string, params: Record<string, string | undefined>) {
  const url = new URL(`${API_ROOT}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { accept: "application/json", "x-goog-api-key": requireApiKey() }, cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || "تعذر جلب معلومات القائمة من YouTube.";
    throw new Error(`YouTube API (${response.status}): ${message}`);
  }
  return payload as YouTubeRecord;
}

async function getPlaylist(playlistId: string) {
  const data = await youtube("playlists", { part: "snippet,contentDetails,status", id: playlistId, maxResults: "1" });
  const playlist = data.items?.[0];
  if (!playlist || playlist.snippet?.channelId !== CHANNEL_ID) throw new Error("هذه القائمة ليست من قناة أحمد السيد المعتمدة.");
  return playlist;
}

async function getPlaylistItems(playlistId: string) {
  const items: YouTubeRecord[] = [];
  let pageToken: string | undefined;
  do {
    const result = await youtube("playlistItems", { part: "snippet,contentDetails", playlistId, maxResults: "50", pageToken });
    items.push(...(result.items ?? []));
    pageToken = result.nextPageToken;
  } while (pageToken);
  return items;
}

function durationToSeconds(value?: string): number | null {
  if (!value) return null;
  const match = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) return null;
  const [, days = "0", hours = "0", minutes = "0", seconds = "0"] = match;
  return Number(days) * 86400 + Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

function thumbnail(thumbnails?: YouTubeRecord) {
  return thumbnails?.maxres?.url || thumbnails?.standard?.url || thumbnails?.high?.url || thumbnails?.medium?.url || thumbnails?.default?.url || null;
}

async function enrichItems(items: YouTubeRecord[]) {
  const unique = new Map<string, YouTubeRecord>();
  for (const item of items) {
    const id = item.contentDetails?.videoId;
    if (id && !unique.has(id)) unique.set(id, item);
  }
  const entries = [...unique.values()];
  const videos = new Map<string, YouTubeRecord>();
  for (let offset = 0; offset < entries.length; offset += 50) {
    const ids = entries.slice(offset, offset + 50).map((item) => item.contentDetails.videoId).join(",");
    const result = await youtube("videos", { part: "snippet,contentDetails", id: ids });
    for (const video of result.items ?? []) videos.set(video.id, video);
  }
  return entries.map((item, index) => {
    const videoId = item.contentDetails.videoId as string;
    const video = videos.get(videoId);
    const snippet = video?.snippet || item.snippet || {};
    return {
      videoId,
      title: snippet.title || `فيديو ${videoId}`,
      position: Number.isInteger(item.snippet?.position) ? item.snippet.position as number : index,
      durationSeconds: durationToSeconds(video?.contentDetails?.duration),
      thumbnailUrl: thumbnail(video?.snippet?.thumbnails || item.snippet?.thumbnails),
    };
  }).sort((a, b) => a.position - b.position);
}

export async function previewYouTubePlaylist(value: string): Promise<PlaylistPreview> {
  const playlistId = normalizePlaylistId(value);
  const [playlist, items] = await Promise.all([getPlaylist(playlistId), getPlaylistItems(playlistId)]);
  return { playlistId, title: playlist.snippet?.title || "بلا عنوان", itemCount: items.length };
}

export async function importYouTubePlaylist(value: string) {
  const playlistId = normalizePlaylistId(value);
  const [playlist, items] = await Promise.all([getPlaylist(playlistId), getPlaylistItems(playlistId)]);
  const lessons = await enrichItems(items);
  const supabase = createSupabaseAdminClient();
  if (!supabase) throw new Error("إعدادات قاعدة البيانات غير مكتملة على الخادم.");

  const slug = `playlist-${playlistId}`;
  const { data: existing, error: existingError } = await supabase.from("materials").select("id,sort_order").eq("slug", slug).maybeSingle();
  if (existingError) throw new Error("تعذر التحقق من وجود السلسلة في قاعدة البيانات.");
  let sortOrder = existing?.sort_order;
  if (sortOrder === undefined || sortOrder === null) {
    const { data, error } = await supabase.from("materials").select("sort_order").eq("kind", "series").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("تعذر ترتيب السلسلة الجديدة.");
    sortOrder = (data?.sort_order ?? -1) + 1;
  }

  const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`;
  const { data: material, error: materialError } = await supabase.from("materials").upsert({
    slug,
    title: playlist.snippet?.title || `سلسلة ${playlistId}`,
    kind: "series",
    material_type: "سلسلة",
    source_url: playlistUrl,
    youtube_playlist_id: playlistId,
    thumbnail_url: thumbnail(playlist.snippet?.thumbnails),
    sort_order: sortOrder,
  }, { onConflict: "slug" }).select("id").single();
  if (materialError || !material) throw new Error("تعذر حفظ السلسلة في قاعدة البيانات.");

  const { data: existingLessons, error: lessonReadError } = await supabase.from("lessons").select("youtube_video_id,status").eq("series_id", material.id);
  if (lessonReadError) throw new Error("تعذر التحقق من الحلقات الموجودة.");
  const statuses = new Map((existingLessons ?? []).map((lesson) => [lesson.youtube_video_id, lesson.status]));
  const rows = lessons.map((lesson) => ({
    series_id: material.id,
    slug: `video-${lesson.videoId}`,
    title: lesson.title,
    youtube_url: `https://www.youtube.com/watch?v=${encodeURIComponent(lesson.videoId)}`,
    youtube_video_id: lesson.videoId,
    duration_seconds: lesson.durationSeconds,
    thumbnail_url: lesson.thumbnailUrl,
    sort_order: lesson.position,
    status: statuses.get(lesson.videoId) || "imported",
  }));
  for (let offset = 0; offset < rows.length; offset += 100) {
    const { error } = await supabase.from("lessons").upsert(rows.slice(offset, offset + 100), { onConflict: "series_id,youtube_video_id" });
    if (error) throw new Error("تعذر مزامنة بعض الحلقات. أعد المحاولة بأمان؛ الاستيراد يستخدم upsert.");
  }

  return { title: playlist.snippet?.title || "بلا عنوان", itemCount: lessons.length };
}
