import type { Place } from '../content/types.ts';
import { Pic } from './Art.tsx';
import { AdvisoryFlag, Cost, MiniStrip, PhotosLink, PriceRow, Wildlife } from './Bits.tsx';
import { MONTHS_FULL, formatMonths, timeline, type Filters, type Trip } from './logic.ts';
import { TYPES } from './style.ts';

function TripCard({ trip }: { trip: Trip }) {
  const { place, rank, season, index } = trip;
  const n = place.s.length;
  const others = place.s.filter((_, i) => i !== index);
  const type = TYPES[season.t];
  return (
    <article className="ev">
      <div className="pic">
        <Pic id={season.t} label={`${type.label} illustration`} />
      </div>
      <div>
        <div className="top">
          <span className="rank">#{rank}</span>
          <h4>{place.n}</h4>
          <Cost tier={place.c} />
          <span className="tag">
            <i style={{ background: type.color }} />
            {type.label} · {formatMonths(season.m)}
          </span>
          {n > 1 && (
            <span className="multi" title={`This place has ${String(n)} ideal seasons`}>
              {index + 1} of {n}
            </span>
          )}
          <AdvisoryFlag place={place} />
        </div>
        <p>
          {season.a} <PhotosLink query={`${place.n} ${season.a.split(/[:;]/)[0] ?? ''}`} />
        </p>
        <p className="x">
          <b>Money-can-buy:</b> {season.x}
        </p>
        <PriceRow price={season.pr} />
        {others.length > 0 && (
          <div className="also">
            <b>Also in {place.n}:</b>{' '}
            {others.map((o) => `${formatMonths(o.m)}, ${TYPES[o.t].label.toLowerCase()}`).join(' · ')}
          </div>
        )}
        <MiniStrip months={season.m} color={type.color} label={formatMonths(season.m)} />
        <div className="an">
          <span className="lbl">Wildlife:</span>
          <Wildlife animals={season.an} />
        </div>
      </div>
    </article>
  );
}

export interface TimelineProps {
  readonly rankedPlaces: readonly { place: Place; rank: number }[];
  readonly filters: Filters;
}

export function Timeline({ rankedPlaces, filters }: TimelineProps) {
  const groups = timeline(rankedPlaces, filters);
  const total = groups.reduce((n, g) => n + g.trips.length, 0);
  if (total === 0) return <p className="empty">Nothing matches these filters.</p>;
  return (
    <>
      {groups.map((g) => (
        <div key={g.month}>
          <div className="mhead">
            <h3>
              {filters.month === 0
                ? MONTHS_FULL[g.month - 1]
                : `In season in ${MONTHS_FULL[g.month - 1] ?? ''}`}
            </h3>
            <span>
              {filters.month === 0
                ? `${String(g.trips.length)} trip${g.trips.length > 1 ? 's' : ''} open`
                : `${String(g.trips.length)} trips, most extraordinary first`}
            </span>
          </div>
          {g.trips.map((t) => (
            <TripCard key={`${t.place.n}-${String(t.index)}`} trip={t} />
          ))}
        </div>
      ))}
    </>
  );
}
