/**
 * Packs a content folder into a bundle to upload from the admin center (docs/CONTENT.md):
 *
 *   npm run bundle -- <content folder> <out.bundle.json> [version]
 *
 * The folder holds places.json (or data.json), photos.json and sp/00.webp, sp/01.webp, … (10×10 sprite sheets
 * of 320×200 photo tiles). Keep the folder and the bundle out of this repository: they are the private content.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUNDLE_FORMAT, MAX_SHEET_BYTES, parseBundle } from '../src/content/bundle.ts';

const [dir, out, versionArg] = process.argv.slice(2);
if (dir === undefined || out === undefined) {
  console.error('usage: npm run bundle -- <content folder> <out.bundle.json> [version]');
  process.exit(2);
}

const read = (name: string): unknown => JSON.parse(readFileSync(join(dir, name), 'utf8')) as unknown;
const placesFile = readdirSync(dir).includes('places.json') ? 'places.json' : 'data.json';
const sheets = readdirSync(join(dir, 'sp'))
  .filter((f) => /^\d{2}\.webp$/.test(f))
  .sort()
  .map((f, i) => {
    if (f !== `${String(i).padStart(2, '0')}.webp`) throw new Error(`sheet ${f} is out of sequence`);
    const bytes = readFileSync(join(dir, 'sp', f));
    if (bytes.length > MAX_SHEET_BYTES) throw new Error(`sheet ${f} is over 1 MB; re-encode it smaller`);
    return bytes.toString('base64');
  });

const text = JSON.stringify({
  format: BUNDLE_FORMAT,
  version: versionArg ?? new Date().toISOString().slice(0, 10),
  places: read(placesFile),
  photos: read('photos.json'),
  sheets,
});
const bundle = parseBundle(text); // the same checks the admin center runs
writeFileSync(out, text);
process.stdout.write(
  `${out}: ${String(bundle.places.length)} places, ${String(Object.keys(bundle.photos).length)} photos, ` +
    `${String(bundle.sheets.length)} sheets, ${String(Math.round(text.length / 1e6))} MB\n`,
);
