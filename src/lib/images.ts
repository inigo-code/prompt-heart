import type { SupabaseClient } from '@supabase/supabase-js';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { newId } from '@/lib/id';
import { stepOut } from '@/lock/trips';

// Attachments are stored on the device as <id>.jpg in the app's documents folder,
// and in the private "prompt-images" bucket as <user id>/<id>.jpg.
export const IMAGE_BUCKET = 'prompt-images';
/**
 * Images each account can keep in the cloud (the profile photo doesn't count). Keeps the free
 * Supabase plan sustainable; extra images stay on the phone. Enforced on the server too
 * (supabase/image_quota.sql). Keep the two in sync.
 */
export const CLOUD_IMAGE_LIMIT = 20;
// Sized for phone screens; about 80–120 KB each, which keeps cloud storage and downloads small.
const MAX_WIDTH = 1024;
const JPEG_QUALITY = 0.65;

/** Attachments need the native file system; the web build only shows that images exist. */
export const imagesSupported = Platform.OS !== 'web';

function imagesDir() {
  const dir = new Directory(Paths.document, 'images');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export const imageFile = (id: string) => new File(imagesDir(), `${id}.jpg`);
export const remotePath = (userId: string, id: string) => `${userId}/${id}.jpg`;

/** Local file uri for an image, or null if it hasn't been downloaded to this device yet. */
export function localImageUri(id: string): string | null {
  if (!imagesSupported) return null;
  const f = imageFile(id);
  return f.exists ? f.uri : null;
}

/** Removes a copy the phone made for us. Only ever touches the app's own cache; if it can't go now, Android clears it in time. */
export function dropTemp(file: File) {
  try {
    if (file.uri.startsWith(Paths.cache.uri) && file.exists) file.delete();
  } catch {}
}

/** Copies any picked/shared image into the images folder as a resized JPEG; returns its new id. */
export async function saveImage(sourceUri: string): Promise<string> {
  const id = newId();
  // A full-size photo is 50 to 200 MB once decoded, so it's decoded once (the resize works from the decoded one) and
  // each piece is let go straight away instead of waiting for the garbage collector.
  const held: { release: () => void }[] = [];
  const hold = <T extends { release: () => void }>(x: T): T => {
    held.push(x);
    return x;
  };
  try {
    let image = hold(await hold(ImageManipulator.manipulate(sourceUri)).renderAsync());
    if (image.width > MAX_WIDTH) image = hold(await hold(ImageManipulator.manipulate(image).resize({ width: MAX_WIDTH })).renderAsync());
    const saved = new File((await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY })).uri);
    await saved.copy(imageFile(id));
    dropTemp(saved);
    return id;
  } finally {
    held.forEach((x) => x.release());
  }
}

/** Opens the photo library; returns ids of the saved copies (empty if cancelled). */
export async function pickImages(limit = 6): Promise<string[]> {
  const result = await stepOut(() =>
    ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: limit,
      quality: 1,
    }),
  );
  if (result.canceled || !result.assets) return [];
  const ids: string[] = [];
  let failure: unknown = null;
  for (const asset of result.assets) {
    // One unreadable picture doesn't cost you the others.
    try {
      ids.push(await saveImage(asset.uri));
    } catch (e) {
      failure = e;
    }
    dropTemp(new File(asset.uri));
  }
  if (ids.length === 0 && failure) throw failure;
  return ids;
}

export function deleteLocalImage(id: string) {
  if (!imagesSupported) return;
  const f = imageFile(id);
  if (f.exists) f.delete();
}

export async function imageBase64(id: string): Promise<string | null> {
  const f = imageFile(id);
  return f.exists ? f.base64() : null;
}

export async function writeImageBase64(id: string, base64: string) {
  const f = imageFile(id);
  if (!f.exists) f.create();
  await f.write(base64, { encoding: 'base64' });
}

// ---- Cloud storage (used by the sync engine) ----

export async function uploadImage(client: SupabaseClient, userId: string, id: string): Promise<'done' | 'missing'> {
  const f = imageFile(id);
  if (!f.exists) return 'missing';
  const { error } = await client.storage
    .from(IMAGE_BUCKET)
    .upload(remotePath(userId, id), await f.arrayBuffer(), { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return 'done';
}

/** Ids of this account's images in the cloud (not the profile photo). */
export async function listRemoteImages(client: SupabaseClient, userId: string): Promise<Set<string>> {
  const ids = new Set<string>();
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await client.storage.from(IMAGE_BUCKET).list(userId, { limit: 100, offset });
    if (error) throw error;
    for (const f of data ?? []) if (f.name !== 'avatar.jpg' && f.name.endsWith('.jpg')) ids.add(f.name.slice(0, -4));
    if (!data || data.length < 100) return ids;
  }
}

export async function deleteRemoteImages(client: SupabaseClient, userId: string, ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await client.storage.from(IMAGE_BUCKET).remove(ids.map((id) => remotePath(userId, id)));
  if (error) throw error;
}

/** How many images download at once, so a new phone fills in quickly without flooding the connection. */
const DOWNLOADS_AT_ONCE = 4;

/**
 * Downloads images this device doesn't have yet, a few at a time, so a first sign-in brings every
 * image over. onImage fires as each one lands. Images that aren't in the cloud (like those over the
 * limit, kept on another phone) are skipped. Returns how many failed and are worth trying again.
 */
export async function downloadMissingImages(
  client: SupabaseClient,
  userId: string,
  ids: string[],
  onProgress?: (done: number, total: number) => void,
  onImage?: () => void,
): Promise<number> {
  const missing = ids.filter((id) => !imageFile(id).exists);
  let next = 0;
  let finished = 0;
  let failed = 0;
  const worker = async () => {
    while (next < missing.length) {
      const id = missing[next++];
      onProgress?.(finished, missing.length);
      try {
        const { data, error } = await client.storage.from(IMAGE_BUCKET).createSignedUrl(remotePath(userId, id), 60);
        if (data?.signedUrl) {
          await File.downloadFileAsync(data.signedUrl, imageFile(id));
          onImage?.();
        } else if (error && !/not found/i.test(error.message)) {
          failed++;
        }
      } catch {
        // A half-finished file would count as downloaded next time.
        const part = imageFile(id);
        if (part.exists) part.delete();
        failed++;
      }
      finished++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(DOWNLOADS_AT_ONCE, missing.length) }, worker));
  if (missing.length) onProgress?.(missing.length, missing.length);
  return failed;
}
