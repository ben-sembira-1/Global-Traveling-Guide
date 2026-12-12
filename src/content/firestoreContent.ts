import {
  Bytes,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import type { SheetSource } from '../atlas/Ranked.tsx';
import type { Bundle } from './bundle.ts';
import { ContentError, parsePhotos, parsePlaces } from './parse.ts';
import type { Content } from './types.ts';

/**
 * Firestore layout of the content (readable only by approved users and admins, writable only by admins; enforced by
 * firestore.rules):
 *   content/meta    – { version, sheets, places, uploadedAt, uploadedBy }   (written last by an upload)
 *   content/data    – { json }   the places
 *   content/photos  – { json }   photo positions and credits
 *   sheets/{nn}     – { webp }   a 10×10 photo sprite sheet, as bytes
 */

export interface ContentMeta {
  readonly version: string;
  readonly sheets: number;
  readonly places: number;
  readonly uploadedAt: Date | null;
  readonly uploadedBy: string;
}

export const sheetId = (n: number): string => String(n).padStart(2, '0');

function jsonField(data: Record<string, unknown> | undefined, what: string): unknown {
  const json = data?.['json'];
  if (typeof json !== 'string') throw new ContentError(`${what} missing`);
  try {
    return JSON.parse(json) as unknown;
  } catch {
    throw new ContentError(`${what} is not valid JSON`);
  }
}

export async function loadMeta(db: Firestore): Promise<ContentMeta | null> {
  const snap = await getDoc(doc(db, 'content', 'meta'));
  const d = snap.data();
  if (d === undefined) return null;
  return {
    version: typeof d['version'] === 'string' ? d['version'] : '',
    sheets: typeof d['sheets'] === 'number' ? d['sheets'] : 0,
    places: typeof d['places'] === 'number' ? d['places'] : 0,
    uploadedAt: (d['uploadedAt'] as Timestamp | null | undefined)?.toDate() ?? null,
    uploadedBy: typeof d['uploadedBy'] === 'string' ? d['uploadedBy'] : '',
  };
}

/** The content, or `null` when none has been uploaded yet. Throws if the rules refuse the read. */
export async function loadContent(db: Firestore): Promise<{ meta: ContentMeta; content: Content } | null> {
  const meta = await loadMeta(db);
  if (meta === null) return null;
  const [data, photos] = await Promise.all([
    getDoc(doc(db, 'content', 'data')),
    getDoc(doc(db, 'content', 'photos')),
  ]);
  return {
    meta,
    content: {
      places: parsePlaces(jsonField(data.data(), 'places')),
      photos: parsePhotos(jsonField(photos.data(), 'photos')),
    },
  };
}

/** Photo sheets read from Firestore on demand, each once, as blob: URLs. */
export function firestoreSheets(db: Firestore): SheetSource {
  const cache = new Map<number, Promise<string>>();
  return {
    load(sheet) {
      let p = cache.get(sheet);
      if (p === undefined) {
        p = getDoc(doc(db, 'sheets', sheetId(sheet))).then((snap) => {
          const webp: unknown = snap.data()?.['webp'];
          if (!(webp instanceof Bytes)) throw new ContentError(`photo sheet ${String(sheet)} missing`);
          return URL.createObjectURL(new Blob([webp.toUint8Array().slice()], { type: 'image/webp' }));
        });
        p.catch(() => cache.delete(sheet));
        cache.set(sheet, p);
      }
      return p;
    },
  };
}

/**
 * Replaces the content with a bundle (admins only; the rules refuse anyone else). Sheets go first and the meta
 * document last, so readers never see a meta that points to sheets that aren't there yet.
 */
export async function uploadBundle(
  db: Firestore,
  bundle: Bundle,
  email: string,
  previousSheets: number,
  onProgress: (done: number, total: number) => void,
): Promise<void> {
  const total = bundle.sheets.length + 3;
  let done = 0;
  const step = () => {
    done++;
    onProgress(done, total);
  };
  for (const [i, bytes] of bundle.sheets.entries()) {
    await setDoc(doc(db, 'sheets', sheetId(i)), { webp: Bytes.fromUint8Array(bytes) });
    step();
  }
  await setDoc(doc(db, 'content', 'data'), { json: JSON.stringify(bundle.places) });
  step();
  await setDoc(doc(db, 'content', 'photos'), { json: JSON.stringify(bundle.photos) });
  step();
  await setDoc(doc(db, 'content', 'meta'), {
    version: bundle.version,
    sheets: bundle.sheets.length,
    places: bundle.places.length,
    uploadedAt: serverTimestamp(),
    uploadedBy: email,
  });
  step();
  // Sheets of a previous, larger upload are no longer used.
  for (let i = bundle.sheets.length; i < previousSheets; i++) await deleteDoc(doc(db, 'sheets', sheetId(i)));
}
