import type { Place, TripType } from '../content/types.ts';
import { TRIP_TYPES } from '../content/types.ts';
import { Pic } from './Art.tsx';
import { TYPES } from './style.ts';

const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;

export interface HeroProps {
  readonly places: readonly Place[];
  readonly photoCount: number;
  readonly types: ReadonlySet<TripType>;
  readonly onType: (t: TripType) => void;
  readonly actions?: React.ReactNode;
}

export function Hero({ places, photoCount, types, onType, actions }: HeroProps) {
  const seasons = places.flatMap((p) => p.s);
  const attractions = places.reduce((n, p) => n + p.t.length, 0);
  const animals = new Set(seasons.flatMap((s) => s.an)).size;
  return (
    <header className="hero">
      <div className="wrap">
        <div className="hero-top">
          <h1>The world&apos;s greatest adventures, season by season</h1>
          {actions !== undefined && <div className="hero-actions">{actions}</div>}
        </div>
        <p>
          Every country (plus Antarctica), ranked by how extraordinary its best trip is, with the
          money-no-object way to do it, the months to go, the wildlife you&apos;ll meet, what each trip costs,
          and everything worth seeing.
        </p>
        <div className="stats">
          <span>
            <b>{places.length}</b>places
          </span>
          <span>
            <b>{seasons.length}</b>trips
          </span>
          <span>
            <b>{attractions.toLocaleString('en-US')}</b>things to see &amp; do
          </span>
          <span>
            <b>{animals}</b>animals to spot
          </span>
          {photoCount > 0 && (
            <span>
              <b>{photoCount}</b>photos
            </span>
          )}
        </div>
        <div className="tiles">
          {TRIP_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className="tile"
              aria-pressed={types.has(t)}
              onClick={() => {
                onType(t);
              }}
            >
              <Pic id={t} label={`${TYPES[t].label} illustration`} />
              <span className="cap">
                <b>
                  <i style={{ background: TYPES[t].color }} />
                  {TYPES[t].label}
                </b>
                <span>
                  {plural(seasons.filter((s) => s.t === t).length, 'trip')} · {TYPES[t].blurb}
                </span>
              </span>
            </button>
          ))}
        </div>
        <small>
          Tap a trip type to filter. Every place has a swipeable row of photos of what to see and do; animals
          and adventures link out to more photos.
        </small>
      </div>
    </header>
  );
}
