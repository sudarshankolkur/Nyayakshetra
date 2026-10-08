import { supabase } from '@/integrations/supabase/client';

export const PHOTO_BUCKET = 'lawyer-photos';
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

async function sniff(file: File): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Returns an error message, or null if the file is valid. */
export async function validatePhoto(file: File): Promise<string | null> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const allowedExt = ALLOWED[file.type];
  const real = await sniff(file);
  if (!allowedExt || !allowedExt.includes(ext) || real !== file.type) {
    return 'Please select a valid JPG, PNG, or WEBP image.';
  }
  if (file.size > MAX_PHOTO_BYTES) return 'Image is too large. Maximum size is 2 MB.';
  return null;
}

/** Uploads to {userId}/photo-{ts}.{ext} and returns the storage path. */
export async function uploadLawyerPhoto(userId: string, file: File): Promise<string> {
  const ext = ALLOWED[file.type][0];
  const path = `${userId}/photo-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error('Profile photo upload failed. Please try again.');
  return path;
}

export async function removeLawyerPhoto(path: string | null | undefined) {
  if (!path || path.startsWith('http')) return;
  await supabase.storage.from(PHOTO_BUCKET).remove([path]);
}

const cache = new Map<string, { url: string; exp: number }>();
export async function getPhotoUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const hit = cache.get(path);
  if (hit && hit.exp > Date.now()) return hit.url;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);
  if (!data?.signedUrl) return null;
  cache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

/** Client photos live at a fixed path in the user's own folder — no database field needed. */
export const clientAvatarPath = (userId: string) => `${userId}/avatar`;

export async function hasClientAvatar(userId: string): Promise<boolean> {
  const { data } = await supabase.storage.from(PHOTO_BUCKET).list(userId, { search: 'avatar' });
  return !!data?.some((f) => f.name === 'avatar');
}

export async function uploadClientAvatar(userId: string, file: File) {
  const path = clientAvatarPath(userId);
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: true, cacheControl: '0' });
  if (error) throw new Error('Profile photo upload failed. Please try again.');
  cache.delete(path);
}

export async function removeClientAvatar(userId: string) {
  const path = clientAvatarPath(userId);
  await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  cache.delete(path);
}
