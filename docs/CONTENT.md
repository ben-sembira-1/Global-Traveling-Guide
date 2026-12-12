# Content

The places, seasons, prices, attractions and photos are **not in this repository** and **not in the built site**.
They live only in Firestore, readable only by people with access ([FIREBASE.md](FIREBASE.md)). A public repository
or a public bundle would hand them to anyone, whatever the sign-in screen does.

## Where it lives

| Firestore        | What                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `content/meta`   | Version, counts, when and by whom it was uploaded (written last by an upload)            |
| `content/data`   | The places as JSON (`src/content/types.ts` describes the shape)                          |
| `content/photos` | Each attraction's photo: sprite sheet, row, column, author, license, source page         |
| `sheets/{nn}`    | Photo sprite sheets: 10×10 tiles of 320×200, WebP bytes, one document each (under 1 MiB) |

The page validates everything it reads (`src/content/parse.ts`), so a bad upload shows an error instead of a broken
page.

## Updating it

1. Keep the content folder outside this repository: `places.json` (or `data.json`), `photos.json` and
   `sp/00.webp`, `sp/01.webp`, …
2. `npm run bundle -- <folder> global-traveling-guide.bundle.json [version]` checks it and writes a bundle
   (`*.bundle.json` is git-ignored).
3. **Admin center → Content → Choose a bundle…**, check the summary, **Upload and replace the content**. Sheets go
   first and the meta document last, so readers never see a half-written upload.

## Photos

Free-licensed only (Creative Commons or public domain, from Wikimedia Commons), each credited in the site with its
author, license and source page. Attractions without a suitable photo show a drawn scene (`src/atlas/art.svg`).

## Development

`npm run dev` without Firebase settings opens the site on `src/content/sample.ts`: fictional places, no photos.
The regression screenshots use it too.
