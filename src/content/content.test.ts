import { BUNDLE_FORMAT, parseBundle } from './bundle.ts';
import { ContentError, parsePhotos, parsePlaces } from './parse.ts';
import { SAMPLE_CONTENT } from './sample.ts';

const roundTrip = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

test('the sample content is valid', () => {
  expect(parsePlaces(roundTrip(SAMPLE_CONTENT.places))).toEqual(SAMPLE_CONTENT.places);
});

test('bad content is refused with a reason', () => {
  const [first] = SAMPLE_CONTENT.places;
  expect(() => parsePlaces('x')).toThrow(ContentError);
  expect(() => parsePlaces([{ ...first, r: 'XX' }])).toThrow(/unknown region/);
  expect(() => parsePlaces([{ ...first, s: [] }])).toThrow(/no seasons/);
  expect(() => parsePlaces([{ ...first, t: [['A', 'reef', [9]]] }])).toThrow(/season index/);
  expect(() => parsePlaces([{ ...first, t: [['A', 'spaceship', [0]]] }])).toThrow(/unknown scene/);
});

test('photo credits must link over https', () => {
  expect(
    parsePhotos({ 'A|B': [0, 1, 2, 'Someone', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/x'] }),
  ).toEqual({
    'A|B': [0, 1, 2, 'Someone', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/x'],
  });
  expect(() => parsePhotos({ 'A|B': [0, 1, 2, 'Someone', '', 'javascript:alert(1)'] })).toThrow(/https/);
});

test('bundles', () => {
  const bundle = {
    format: BUNDLE_FORMAT,
    version: '2026-12-12',
    places: SAMPLE_CONTENT.places,
    photos: { 'Sample Highlands|Coral atoll': [0, 0, 5, 'Someone', 'CC0', 'https://example.org/f'] },
    sheets: [btoa('webp')],
  };
  const parsed = parseBundle(JSON.stringify(bundle));
  expect(parsed.version).toBe('2026-12-12');
  expect(parsed.places).toHaveLength(4);
  expect(new TextDecoder().decode(parsed.sheets[0])).toBe('webp');
  expect(() => parseBundle('{')).toThrow(/JSON/);
  expect(() => parseBundle(JSON.stringify({ ...bundle, format: 'x' }))).toThrow(/bundle/);
  expect(() => parseBundle(JSON.stringify({ ...bundle, sheets: [] }))).toThrow(/missing sheet/);
});
