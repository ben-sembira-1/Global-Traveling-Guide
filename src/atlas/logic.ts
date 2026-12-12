import type { Attraction, Place, Region, Season, TripType } from '../content/types.ts';

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
export const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const monthName = (m: number): string => MONTHS[m - 1] ?? '?';

/** Consecutive runs of months (wrapping Dec→Jan), in the order the season lists them. */
export function monthRuns(months: readonly number[]): [number, number][] {
  const set = new Set(months);
  const out: [number, number][] = [];
  for (let i = 1; i <= 12; i++) {
    if (!set.has(i) || set.has(i === 1 ? 12 : i - 1)) continue;
    let end = i;
    let n = 1;
    while (n < 12 && set.has((end % 12) + 1)) {
      end = (end % 12) + 1;
      n++;
    }
    out.push([i, end]);
  }
  if (out.length === 0 && set.size === 12) out.push([1, 12]);
  return out.sort((a, b) => months.indexOf(a[0]) - months.indexOf(b[0]));
}

/** "Nov–Mar", "Jan & Jul–Aug". */
export function formatMonths(months: readonly number[]): string {
  return monthRuns(months)
    .map(([a, b]) => (a === b ? monthName(a) : `${monthName(a)}–${monthName(b)}`))
    .join(' & ');
}

/** Thousands of dollars → "$600", "$2.5k", "$14k". */
export function usd(thousands: number): string {
  if (thousands < 1) return `$${String(Math.round(thousands * 1000))}`;
  return `$${Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1)}k`;
}

/** The adventure's headline, for keys and tooltips. */
export function headline(a: string): string {
  return (a.split(/[:;]| — /)[0] ?? a).slice(0, 54);
}

export interface Filters {
  readonly query: string;
  /** 0 = any month. */
  readonly month: number;
  readonly region: Region | '';
  /** 0 any, 1 "$ only", 2 "up to $$", 3 "$$$ only". */
  readonly cost: 0 | 1 | 2 | 3;
  readonly hideAdvisories: boolean;
  readonly types: ReadonlySet<TripType>;
}

export const NO_FILTERS: Filters = {
  query: '',
  month: 0,
  region: '',
  cost: 0,
  hideAdvisories: false,
  types: new Set(),
};

function searchText(p: Place, s: Season): string {
  return [p.n, s.a, s.x, ...s.an, ...p.t.map((t) => t[0])].join(' ').toLowerCase();
}

export function seasonMatches(p: Place, s: Season, f: Filters): boolean {
  if (f.types.size > 0 && !f.types.has(s.t)) return false;
  if (f.month !== 0 && !s.m.includes(f.month)) return false;
  const q = f.query.trim().toLowerCase();
  return q === '' || searchText(p, s).includes(q);
}

export function placeMatches(p: Place, f: Filters): boolean {
  if (f.region !== '' && p.r !== f.region) return false;
  if (f.hideAdvisories && p.f === 1) return false;
  if (f.cost === 1 && p.c !== 1) return false;
  if (f.cost === 2 && p.c > 2) return false;
  if (f.cost === 3 && p.c !== 3) return false;
  return p.s.some((s) => seasonMatches(p, s, f));
}

export interface Trip {
  readonly place: Place;
  /** 1-based rank of the place (most extraordinary first). */
  readonly rank: number;
  readonly season: Season;
  readonly index: number;
}

/** Places ranked by wow score (ties by name), with their rank. */
export function ranked(places: readonly Place[]): { place: Place; rank: number }[] {
  return [...places]
    .sort((a, b) => b.w - a.w || a.n.localeCompare(b.n))
    .map((place, i) => ({ place, rank: i + 1 }));
}

/** Timeline groups: by the month each season opens (or one group for a chosen month), best places first. */
export function timeline(
  rankedPlaces: readonly { place: Place; rank: number }[],
  f: Filters,
): { month: number; trips: Trip[] }[] {
  const trips: Trip[] = rankedPlaces
    .filter(({ place }) => placeMatches(place, f))
    .flatMap(({ place, rank }) =>
      place.s.flatMap((season, index) =>
        seasonMatches(place, season, f) ? [{ place, rank, season, index }] : [],
      ),
    );
  if (f.month !== 0) return [{ month: f.month, trips }];
  const groups = new Map<number, Trip[]>();
  for (const t of trips) {
    const m = t.season.m[0] ?? 1;
    groups.set(m, [...(groups.get(m) ?? []), t]);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([month, list]) => ({ month, trips: list }));
}

export const seasonsOf = (a: Attraction): readonly number[] => (a[2].length > 0 ? a[2] : [0]);

/** Attractions of one season first, the others after (in their order); `null` keeps the original order. */
export function focusOrder(attractions: readonly Attraction[], season: number | null): Attraction[] {
  if (season === null) return [...attractions];
  const inSeason = (a: Attraction) => seasonsOf(a).includes(season);
  return [...attractions.filter(inSeason), ...attractions.filter((a) => !inSeason(a))];
}

/** The cheapest minimum price of a place's trips. */
export const fromPrice = (p: Place): number => Math.min(...p.s.map((s) => s.pr.p[0]));
