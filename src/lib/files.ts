import "server-only";
import { isSupabaseConfigured } from "./config";
import { newId } from "./store";
import { supabaseAdmin } from "./supabase";

/**
 * Work-proof files (photos, videos, PDFs, documents).
 * - Database mode: private Supabase Storage bucket "proofs"; opened through /api/files/... with a short signed link.
 * - Demo mode: kept in memory (cleared when the server restarts).
 * Files are only ever served after checking that the viewer can see the task.
 */

export const MAX_FILE_MB = 25;
const g = globalThis as unknown as { __ccFiles?: Map<string, { type: string; data: Uint8Array }> };
const mem = () => (g.__ccFiles ??= new Map());

export function taskIdFromKey(key: string) {
  return key.split("/")[0];
}

export async function saveProofFile(taskId: string, file: File): Promise<{ url: string; name: string }> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`Files must be smaller than ${MAX_FILE_MB} MB. For bigger videos, upload to Google Drive and paste the link.`);
  const clean = file.name.replace(/[^\w.\- ]+/g, "_").slice(-80) || "file";
  const key = `${taskId}/${newId()}-${clean}`;
  if (!isSupabaseConfigured) {
    mem().set(key, { type: file.type || "application/octet-stream", data: new Uint8Array(await file.arrayBuffer()) });
  } else {
    const { error } = await supabaseAdmin().storage.from("proofs").upload(key, file, { contentType: file.type || undefined, upsert: false });
    if (error) throw new Error(`Upload failed: ${error.message}`);
  }
  return { url: `/api/files/${key.split("/").map(encodeURIComponent).join("/")}`, name: file.name };
}

export async function openProofFile(key: string): Promise<{ redirect: string } | { type: string; data: Uint8Array } | null> {
  if (!isSupabaseConfigured) return mem().get(key) ?? null;
  const { data, error } = await supabaseAdmin().storage.from("proofs").createSignedUrl(key, 120);
  return error || !data ? null : { redirect: data.signedUrl };
}
