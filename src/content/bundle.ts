import { ContentError, parsePhotos, parsePlaces } from './parse.ts';
import type { Photos, Place } from './types.ts';

/**
 * A content bundle: everything the site shows, in one JSON file the owner keeps privately and uploads from the
 * admin center (docs/CONTENT.md). It is never committed to this repository.
 *
 *   { "format": "was-content/1", "version": "...", "places": [...], "photos": {...},
 *     "sheets": ["<base64 webp>", ...] }
 */
export const BUNDLE_FORMAT = 'was-content/1';

/** Firestore's document limit is 1 MiB; a sheet is stored as bytes in one document. */
export const MAX_SHEET_BYTES = 1_000_000;

export interface Bundle {
  readonly version: string;
  readonly places: readonly Place[];
  readonly photos: Photos;
  readonly sheets: readonly Uint8Array[];
}

function decodeBase64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function parseBundle(text: string): Bundle {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ContentError('not a JSON file');
  }
  if (typeof raw !== 'object' || raw === null) throw new ContentError('not a content bundle');
  const b = raw as Record<string, unknown>;
  if (b['format'] !== BUNDLE_FORMAT) throw new ContentError(`not a ${BUNDLE_FORMAT} bundle`);
  const version = b['version'];
  if (typeof version !== 'string' || version === '') throw new ContentError('bundle version missing');
  const places = parsePlaces(b['places']);
  const photos = parsePhotos(b['photos']);
  const sheetsRaw = b['sheets'];
  if (!Array.isArray(sheetsRaw) || !sheetsRaw.every((s) => typeof s === 'string'))
    throw new ContentError('sheets must be a list of base64 images');
  const sheets = sheetsRaw.map((s: string, i) => {
    const bytes = decodeBase64(s);
    if (bytes.length > MAX_SHEET_BYTES) throw new ContentError(`sheet ${String(i)} is over 1 MB`);
    return bytes;
  });
  for (const [key, p] of Object.entries(photos))
    if (p[0] >= sheets.length) throw new ContentError(`photo ${key} points to a missing sheet`);
  return { version, places, photos, sheets };
}
