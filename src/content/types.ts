/** The site's content model. The real content lives only in Firestore (docs/CONTENT.md); never in this repo. */

export const TRIP_TYPES = ['snow', 'desert', 'beach', 'wild', 'culture', 'jungle', 'dive', 'trek'] as const;
export type TripType = (typeof TRIP_TYPES)[number];

export const REGIONS = {
  AN: 'Antarctica',
  AF: 'Africa',
  EU: 'Europe',
  ME: 'Middle East & Caucasus',
  AS: 'Asia',
  OC: 'Oceania',
  NA: 'North America',
  CA: 'Central America & Caribbean',
  SA: 'South America',
} as const;
export type Region = keyof typeof REGIONS;

/** Illustration keys an attraction can use when it has no photo (src/atlas/art.svg). */
export const SCENES = [
  'volcano',
  'falls',
  'glacier',
  'peak',
  'canyon',
  'lake',
  'reef',
  'whale',
  'beach',
  'island',
  'dunes',
  'temple',
  'ruins',
  'oldtown',
  'castle',
  'city',
  'food',
  'fest',
  'cave',
  'forest',
  'cat',
  'ape',
  'bird',
  'safari',
  'polar',
  'aurora',
  'balloon',
  'boat',
  'train',
  'spring',
  'river',
  'village',
  'ski',
  'dome',
  'vine',
] as const;
export type Scene = (typeof SCENES)[number];

export interface Price {
  /** Trip length in days. */
  readonly d: number;
  /** Min, standard, luxury per person, in thousands of US dollars, excluding the international flight. */
  readonly p: readonly [number, number, number];
  /** What the price includes or assumes, or ''. */
  readonly n: string;
}

export interface Season {
  readonly t: TripType;
  /** Months 1–12 in the order the window runs (Nov, Dec, Jan…). */
  readonly m: readonly number[];
  /** The adventure. */
  readonly a: string;
  /** The money-can-buy version. */
  readonly x: string;
  /** Wildlife you'll see. */
  readonly an: readonly string[];
  readonly pr: Price;
}

/** An attraction: name, illustration, and the indexes of the seasons it belongs to. */
export type Attraction = readonly [name: string, scene: Scene, seasons: readonly number[]];

export interface Place {
  readonly n: string;
  readonly r: Region;
  /** Wow score, 0–100: how extraordinary the best trip is. */
  readonly w: number;
  /** Cost tier 1–3 ($, $$, $$$). */
  readonly c: 1 | 2 | 3;
  /** 1 when the U.S. State Department rates the country Level 4, do not travel. */
  readonly f: 0 | 1;
  readonly t: readonly Attraction[];
  readonly s: readonly Season[];
}

/** A photo tile: sprite sheet, row and column in it (10×10 tiles of 320×200), author, license, source page. */
export type Photo = readonly [
  sheet: number,
  row: number,
  col: number,
  author: string,
  license: string,
  url: string,
];

/** Photos by `<place name>|<attraction name>`. */
export type Photos = Readonly<Record<string, Photo>>;

export interface Content {
  readonly places: readonly Place[];
  readonly photos: Photos;
}

export const photoKey = (place: string, attraction: string): string => `${place}|${attraction}`;
