import { useMemo, useState } from 'react';
import type { Content, TripType } from '../content/types.ts';
import { ArtSprite } from './Art.tsx';
import { FilterBar, type View } from './FilterBar.tsx';
import { Hero } from './Hero.tsx';
import { NO_FILTERS, placeMatches, ranked, seasonMatches, type Filters } from './logic.ts';
import { Ranked, type SheetSource } from './Ranked.tsx';
import { Timeline } from './Timeline.tsx';
import './atlas.css';

export interface AtlasProps {
  readonly content: Content;
  /** Photo sprite sheets; `null` shows drawn scenes only (sample content). */
  readonly sheets: SheetSource | null;
  readonly view: View;
  readonly onView: (v: View) => void;
  /** Account and admin controls, shown in the header. */
  readonly actions?: React.ReactNode;
  /** Shown under the timeline and the list (e.g. that this is sample content). */
  readonly notice?: React.ReactNode;
}

function Credits({ content }: { content: Content }) {
  const [open, setOpen] = useState(false);
  const rows = content.places.flatMap((p) =>
    p.t.flatMap((a) => {
      const ph = content.photos[`${p.n}|${a[0]}`];
      return ph === undefined ? [] : [{ key: `${p.n}|${a[0]}`, name: a[0], place: p.n, ph }];
    }),
  );
  if (rows.length === 0) return null;
  return (
    <details
      className="credits"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
      }}
    >
      <summary>Photo credits</summary>
      {open && (
        <div className="crl">
          {rows.map(({ key, name, place, ph }) => (
            <p key={key}>
              {name} ({place}):{' '}
              {ph[5] === '' ? (
                ph[3]
              ) : (
                <a href={ph[5]} target="_blank" rel="noopener">
                  {ph[3]}
                </a>
              )}
              {ph[4] === '' ? '' : `, ${ph[4]}`}
            </p>
          ))}
        </div>
      )}
    </details>
  );
}

export function Atlas({ content, sheets, view, onView, actions, notice }: AtlasProps) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const rankedPlaces = useMemo(() => ranked(content.places), [content.places]);
  const shown = content.places.filter((p) => placeMatches(p, filters));
  const trips = shown.reduce((n, p) => n + p.s.filter((s) => seasonMatches(p, s, filters)).length, 0);
  const toggleType = (t: TripType) => {
    const types = new Set(filters.types);
    if (types.has(t)) types.delete(t);
    else types.add(t);
    setFilters({ ...filters, types });
  };
  return (
    <div className={view === 'ranked' ? 'atlas ranked' : 'atlas'}>
      <ArtSprite />
      <Hero
        places={content.places}
        photoCount={Object.keys(content.photos).length}
        types={filters.types}
        onType={toggleType}
        {...(actions === undefined ? {} : { actions })}
      />
      <FilterBar
        view={view}
        onView={onView}
        filters={filters}
        onFilters={setFilters}
        count={`${String(shown.length)} places · ${String(trips)} trips`}
      />
      <section id="timeline" role="tabpanel" aria-labelledby="tab-year" hidden={view !== 'year'}>
        <div className="wrap">
          <h2>The adventure year</h2>
          <p className="lede">
            Each season sits under the month it opens, ranked inside the month by how extraordinary it is. An
            orange <b className="acc">2 of 3</b> badge marks a country with several ideal seasons offering
            different things; the other seasons are listed beneath it. Pick a month above to see everything in
            season then, or switch to <b>Every place, ranked</b> for each country&apos;s photos and full year.
          </p>
          {view === 'year' && <Timeline rankedPlaces={rankedPlaces} filters={filters} />}
        </div>
      </section>
      <section id="list" role="tabpanel" aria-labelledby="tab-ranked" hidden={view !== 'ranked'}>
        <div className="wrap">
          <h2>Every place, ranked</h2>
          <p className="lede">
            Sorted from most to least extraordinary (wow score out of 100). Each strip is the year, January to
            December, and every season of a place has its own colour, named in the key under the row. A dot on
            each attraction shows which season it belongs to; several dots mean it works in any of them. Tap a
            season in the key to bring its attractions to the front and grey out the rest; tap it again to
            reset.
          </p>
          {view === 'ranked' && (
            <Ranked rankedPlaces={rankedPlaces} filters={filters} photos={content.photos} sheets={sheets} />
          )}
        </div>
      </section>
      <div className="wrap">
        {notice}
        <p className="note">
          <b>Prices</b> are rough per-person estimates in US dollars for the trip length shown. They leave out
          the international flight to the country, but include extra flights a trip can&apos;t happen without
          (bush planes, Galápagos and Svalbard flights, charters to remote camps). <b>Min</b> is the cheapest
          sensible way to do it, <b>Standard</b> comfortable and guided, <b>Luxury</b> the money-can-buy
          version. Wow scores, seasons and $–$$$ tiers are editorial estimates for planning, not quotes.
          &quot;Do-not-travel&quot; marks the countries the U.S. State Department rated Level 4 as of
          mid-2026; advisories change, so check your own government&apos;s before booking. Photos come from
          Wikipedia articles via Wikimedia Commons, each under its own free license; where no suitable photo
          was found, a drawn scene stands in.
        </p>
        <Credits content={content} />
      </div>
    </div>
  );
}
