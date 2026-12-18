// Premium: the prompt book (PDF) and prompt cards (pictures), made on the phone and handed to the share sheet, the same
// way exports are. Nothing is uploaded.
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

import { OBJECT_FILES, hasObject } from '@/components/Object3D';
import { APP_NAME, APP_SLUG } from '@/lib/app';
import { FONT_FACES } from '@/lib/fontFiles';
import { dropTemp } from '@/lib/images';
import type { BookImages } from '@/lib/promptBook';
import { stepOut } from '@/lock/trips';

const stamp = () => new Date().toISOString().slice(0, 10);
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'prompt';

/** Gives a made file a readable name in the cache (clearing earlier ones), then opens the share sheet. */
async function shareMade(uri: string, name: string, mimeType: string, dialogTitle: string) {
  const file = new File(uri);
  // Earlier ones are cleared from where this one was made (the cache, or a folder in it), so the name is free.
  for (const place of new Set([Paths.cache.uri, file.parentDirectory.uri])) {
    const dir = place === Paths.cache.uri ? Paths.cache : file.parentDirectory;
    for (const old of dir.list()) if (old instanceof File && old.name.startsWith(`${APP_SLUG}-made-`)) dropTemp(old);
  }
  file.rename(`${APP_SLUG}-made-${name}`);
  await stepOut(() => Sharing.shareAsync(file.uri, { mimeType, dialogTitle, UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : 'public.png' }));
}

// The faces the book uses, as CSS families and weights.
const BOOK_FONTS = [
  ['Figtree', 400, 'Figtree-400'],
  ['Figtree', 600, 'Figtree-600'],
  ['Figtree', 700, 'Figtree-700'],
  ['Figtree', 800, 'Figtree-800'],
  ['Bricolage', 800, 'Bricolage-800'],
] as const;

/** The app's fonts as @font-face rules with the files inlined, so the PDF is set in them. Empty if they can't be read. */
async function bookFontCss(): Promise<string> {
  try {
    const rules = await Promise.all(
      BOOK_FONTS.map(async ([family, weight, face]) => {
        const asset = await Asset.fromModule(FONT_FACES[face]).downloadAsync();
        const data = await new File(asset.localUri ?? asset.uri).base64();
        return `@font-face { font-family: ${family}; font-weight: ${weight}; src: url(data:font/ttf;base64,${data}) format('truetype'); }`;
      }),
    );
    return rules.join('\n');
  } catch {
    return '';
  }
}

/** A bundled picture as a data: URI, or undefined if it can't be read. */
async function dataUri(module: number, mime: string): Promise<string | undefined> {
  try {
    const asset = await Asset.fromModule(module).downloadAsync();
    return `data:${mime};base64,${await new File(asset.localUri ?? asset.uri).base64()}`;
  } catch {
    return undefined;
  }
}

/** The app icon and the named 3D objects, for the book's covers and category pages. */
async function bookImages(objects: string[]): Promise<BookImages> {
  const names = [...new Set(objects)].filter(hasObject);
  const [icon, ...pics] = await Promise.all([dataUri(ICON, 'image/png'), ...names.map((n) => dataUri(OBJECT_FILES[n], 'image/webp'))]);
  return { icon, objects: Object.fromEntries(names.map((n, i) => [n, pics[i]]).filter(([, uri]) => uri)) };
}

const ICON = require('../../assets/brand/app-icon.png');

/**
 * The book as a PDF. `objects`: the 3D objects its categories use. On the web, the browser's print window (where
 * "Save as PDF" lives), without pictures.
 */
export async function shareBook(makeHtml: (fontCss: string, images: BookImages) => string, title: string, objects: string[] = []) {
  if (Platform.OS === 'web') return Print.printAsync({ html: makeHtml('', {}) });
  const [fontCss, images] = await Promise.all([bookFontCss(), bookImages(objects)]);
  const html = makeHtml(fontCss, images);
  // A5 at 72 points to the inch.
  const { uri } = await Print.printToFileAsync({ html, width: 420, height: 595 });
  await shareMade(uri, `${slug(title)}-${stamp()}.pdf`, 'application/pdf', `Share ${APP_NAME} book`);
}

/** A card as a picture, three times its size on screen so it stays sharp when posted. */
export async function shareCard(view: RefObject<ComponentRef<typeof View> | null>, title: string) {
  if (Platform.OS === 'web') throw new Error('Cards are saved from the app.');
  const uri = await captureRef(view, { format: 'png', quality: 1, result: 'tmpfile' });
  await shareMade(uri, `${slug(title)}.png`, 'image/png', `Share ${APP_NAME} card`);
}
