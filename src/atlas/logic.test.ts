import { SAMPLE_CONTENT } from '../content/sample.ts';
import {
  NO_FILTERS,
  focusOrder,
  formatMonths,
  fromPrice,
  headline,
  monthRuns,
  placeMatches,
  ranked,
  timeline,
  usd,
} from './logic.ts';

const places = SAMPLE_CONTENT.places;
const first = () => {
  const p = places[0];
  if (p === undefined) throw new Error('no sample place');
  return p;
};

test('month runs wrap over the new year and keep the season order', () => {
  expect(monthRuns([11, 12, 1, 2, 3])).toEqual([[11, 3]]);
  expect(formatMonths([11, 12, 1, 2, 3])).toBe('Nov–Mar');
  expect(formatMonths([1, 2, 6, 7, 8, 9])).toBe('Jan–Feb & Jun–Sep');
  expect(formatMonths([9])).toBe('Sep');
  expect(formatMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe('Jan–Dec');
});

test('prices', () => {
  expect(usd(0.6)).toBe('$600');
  expect(usd(2.5)).toBe('$2.5k');
  expect(usd(14)).toBe('$14k');
  expect(fromPrice(first())).toBe(1);
});

test('headline cuts at the first colon', () => {
  expect(headline('Okavango at full flood: mokoro canoes')).toBe('Okavango at full flood');
});

test('ranking is by wow score', () => {
  expect(ranked(places).map((r) => r.rank)).toEqual([1, 2, 3, 4]);
  expect(ranked(places)[0]?.place.n).toBe('Sample Highlands');
});

test('filters', () => {
  expect(places.filter((p) => placeMatches(p, { ...NO_FILTERS, hideAdvisories: true }))).toHaveLength(3);
  expect(places.filter((p) => placeMatches(p, { ...NO_FILTERS, cost: 1 }))).toHaveLength(1);
  expect(places.filter((p) => placeMatches(p, { ...NO_FILTERS, query: 'walrus' }))).toHaveLength(1);
  expect(
    places.filter((p) => placeMatches(p, { ...NO_FILTERS, types: new Set(['dive'] as const) })),
  ).toHaveLength(2);
});

test('timeline groups by opening month, or lists one month', () => {
  const groups = timeline(ranked(places), NO_FILTERS);
  expect(groups.map((g) => g.month)).toEqual([1, 3, 4, 5, 6, 7, 11]);
  const july = timeline(ranked(places), { ...NO_FILTERS, month: 7 });
  expect(july).toHaveLength(1);
  expect(july[0]?.trips.map((t) => t.place.n)).toEqual([
    'Sample Highlands',
    'Sample Highlands',
    'Example Fjords',
    'Demo Isles',
  ]);
});

test('focusing a season puts its attractions first', () => {
  const p = first();
  const order = focusOrder(p.t, 2).map((a) => a[0]);
  expect(order.slice(0, 3)).toEqual(['Old harbour town', 'Coral atoll', 'Reef snorkelling']);
  expect(focusOrder(p.t, null)).toEqual(p.t);
});
