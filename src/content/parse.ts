import {
  REGIONS,
  SCENES,
  TRIP_TYPES,
  type Attraction,
  type Photo,
  type Photos,
  type Place,
  type Region,
  type Scene,
  type Season,
  type TripType,
} from './types.ts';

/** Content read from Firestore or an uploaded bundle is checked before use: a bad upload can't break the page. */
export class ContentError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isMonth = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 1 && v <= 12;
const isType = (v: unknown): v is TripType => TRIP_TYPES.includes(v as TripType);
const isScene = (v: unknown): v is Scene => SCENES.includes(v as Scene);
const isRegion = (v: unknown): v is Region => isStr(v) && Object.hasOwn(REGIONS, v);

function fail(where: string, what: string): never {
  throw new ContentError(`${where}: ${what}`);
}

function parseSeason(v: unknown, where: string): Season {
  if (!isObj(v)) fail(where, 'not an object');
  const { t, m, a, x, an, pr } = v;
  if (!isType(t)) fail(where, `unknown trip type ${String(t)}`);
  if (!Array.isArray(m) || m.length === 0 || !m.every(isMonth)) fail(where, 'months must be 1–12');
  if (!isStr(a) || !isStr(x)) fail(where, 'adventure text missing');
  if (!Array.isArray(an) || !an.every(isStr)) fail(where, 'wildlife must be a list of names');
  if (!isObj(pr)) fail(where, 'price missing');
  const { d, p, n } = pr;
  if (!isNum(d) || !Array.isArray(p) || p.length !== 3 || !p.every(isNum) || !isStr(n))
    fail(where, 'price must be {d, p: [min, standard, luxury], n}');
  const [min, std, lux] = p as [number, number, number];
  return { t, m, a, x, an, pr: { d, p: [min, std, lux], n } };
}

function parseAttraction(v: unknown, seasons: number, where: string): Attraction {
  if (!Array.isArray(v) || v.length < 2) fail(where, 'must be [name, scene, seasons]');
  const [name, scene, idx] = v as unknown[];
  if (!isStr(name)) fail(where, 'name missing');
  if (!isScene(scene)) fail(where, `unknown scene ${String(scene)}`);
  const list = Array.isArray(idx) ? idx : [0];
  if (!list.every((i) => isNum(i) && Number.isInteger(i) && i >= 0 && i < seasons))
    fail(where, 'season index out of range');
  return [name, scene, list as number[]];
}

export function parsePlaces(v: unknown): Place[] {
  if (!Array.isArray(v)) fail('places', 'not a list');
  return v.map((p, i): Place => {
    const where = `place ${String(i)}`;
    if (!isObj(p)) fail(where, 'not an object');
    const { n, r, w, c, f, t, s } = p;
    if (!isStr(n) || n === '') fail(where, 'name missing');
    const at = `${where} (${n})`;
    if (!isRegion(r)) fail(at, `unknown region ${String(r)}`);
    if (!isNum(w)) fail(at, 'wow score missing');
    if (c !== 1 && c !== 2 && c !== 3) fail(at, 'cost tier must be 1, 2 or 3');
    if (!Array.isArray(s) || s.length === 0) fail(at, 'no seasons');
    const seasons = s.map((x, j) => parseSeason(x, `${at} season ${String(j)}`));
    if (!Array.isArray(t)) fail(at, 'attractions missing');
    const attractions = t.map((x, j) => parseAttraction(x, seasons.length, `${at} attraction ${String(j)}`));
    return { n, r, w, c, f: f === 1 ? 1 : 0, t: attractions, s: seasons };
  });
}

export function parsePhotos(v: unknown): Photos {
  if (!isObj(v)) fail('photos', 'not an object');
  const out: Record<string, Photo> = {};
  for (const [key, p] of Object.entries(v)) {
    if (!Array.isArray(p) || p.length < 6)
      fail(`photo ${key}`, 'must be [sheet, row, col, author, license, url]');
    const [sheet, row, col, author, license, url] = p as unknown[];
    if (![sheet, row, col].every((x) => isNum(x) && Number.isInteger(x) && x >= 0 && x < 100))
      fail(`photo ${key}`, 'bad position');
    if (!isStr(author) || !isStr(license) || !isStr(url)) fail(`photo ${key}`, 'credit missing');
    if (url !== '' && !url.startsWith('https://')) fail(`photo ${key}`, 'source must be an https link');
    out[key] = [sheet as number, row as number, col as number, author, license, url];
  }
  return out;
}
