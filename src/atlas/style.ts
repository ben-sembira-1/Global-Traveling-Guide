import type { Scene, TripType } from '../content/types.ts';

export interface TypeInfo {
  readonly label: string;
  /** CSS colour (a validated categorical palette, light and dark). */
  readonly color: string;
  readonly blurb: string;
}

export const TYPES: Readonly<Record<TripType, TypeInfo>> = {
  snow: { label: 'Snow, ice & aurora', color: 'var(--c1)', blurb: 'Polar bears, penguins, orcas' },
  desert: { label: 'Desert & expedition', color: 'var(--c2)', blurb: 'Camels, oryx, fennec foxes' },
  beach: { label: 'Beach & islands', color: 'var(--c3)', blurb: 'Turtles, dolphins, rays' },
  wild: { label: 'Safari & wildlife', color: 'var(--c4)', blurb: 'Lions, gorillas, elephants' },
  culture: { label: 'Culture & festivals', color: 'var(--c5)', blurb: 'Balloons, temples, carnivals' },
  jungle: { label: 'Jungle & rivers', color: 'var(--c6)', blurb: 'Orangutans, jaguars, macaws' },
  dive: { label: 'Diving & ocean', color: 'var(--c7)', blurb: 'Whale sharks, mantas, whales' },
  trek: { label: 'Trekking & peaks', color: 'var(--c8)', blurb: 'Snow leopards, ibex, condors' },
};

/** Season colours inside one place: the same validated palette, in fixed order. */
const SEASON_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'] as const;
export const seasonColor = (i: number): string => SEASON_COLORS[i % SEASON_COLORS.length] ?? 'var(--c1)';

/** Some attraction scenes reuse a trip-type illustration. */
const SCENE_ART: Partial<Record<Scene, string>> = {
  safari: 'wild',
  polar: 'snow',
  dunes: 'desert',
  reef: 'dive',
  ape: 'jungle',
};
export const sceneArt = (s: Scene): string => SCENE_ART[s] ?? s;

/** A link that opens more photos of something in a new tab. */
export const photosLink = (q: string): string =>
  `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
