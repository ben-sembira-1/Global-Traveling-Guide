import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  REGIONS,
  photoKey,
  type Attraction,
  type Photos,
  type Place,
  type Season,
} from '../content/types.ts';
import { Pic } from './Art.tsx';
import { Cost, PhotosLink, PriceRow, Wildlife } from './Bits.tsx';
import {
  MONTHS,
  MONTHS_FULL,
  focusOrder,
  formatMonths,
  fromPrice,
  headline,
  placeMatches,
  seasonMatches,
  seasonsOf,
  usd,
  type Filters,
} from './logic.ts';
import { TYPES, photosLink, sceneArt, seasonColor } from './style.ts';

/** Loads a photo sprite sheet and returns a URL the page can show (a blob: URL). */
export interface SheetSource {
  load(sheet: number): Promise<string>;
}

function Strip({ place, filters }: { place: Place; filters: Filters }) {
  return (
    <div className="strip">
      {MONTHS.map((m, i) => {
        const active = place.s
          .map((s, idx) => ({ s, idx }))
          .filter(({ s }) => seasonMatches(place, s, filters) && s.m.includes(i + 1));
        const title = active.length > 0 ? active.map(({ s }) => headline(s.a)).join(' / ') : 'off-season';
        return (
          <span key={m} title={`${MONTHS_FULL[i] ?? m}: ${title}`}>
            {active.map(({ idx }) => (
              <i key={idx} data-s={idx} style={{ background: seasonColor(idx) }} />
            ))}
          </span>
        );
      })}
    </div>
  );
}

function AttractionCard({
  place,
  attraction,
  photo,
  sheetUrl,
  dim,
}: {
  place: Place;
  attraction: Attraction;
  photo: Photos[string] | undefined;
  sheetUrl: string | undefined;
  dim: boolean;
}) {
  const [name, scene] = attraction;
  const seasons = seasonsOf(attraction);
  const best = seasons.map((i) => formatMonths(place.s[i]?.m ?? [])).join(' or ');
  const credit =
    photo === undefined
      ? undefined
      : `Photo: ${photo[3]}${photo[4] === '' ? '' : `, ${photo[4]}`} (Wikimedia Commons)`;
  return (
    <a
      className={dim ? 'th dim' : 'th'}
      href={photosLink(`${name} ${place.n.replace(/ \(.*\)/, '')}`)}
      target="_blank"
      rel="noopener"
      title={credit}
    >
      <span className="im">
        <span className="dots" title={`Best: ${best}`}>
          {seasons.map((i) => (
            <i key={i} style={{ background: seasonColor(i) }} />
          ))}
        </span>
        {photo !== undefined && sheetUrl !== undefined ? (
          <img
            className="sp"
            src={sheetUrl}
            alt={name}
            decoding="async"
            style={{ transform: `translate(${String(-10 * photo[2])}%, ${String(-10 * photo[1])}%)` }}
          />
        ) : (
          <Pic id={sceneArt(scene)} label={name} />
        )}
        <em>More ↗</em>
      </span>
      <span className="name">{name}</span>
    </a>
  );
}

function SeasonCard({ place, season, index }: { place: Place; season: Season; index: number }) {
  const type = TYPES[season.t];
  return (
    <div className="card">
      <div className="pic">
        <Pic id={season.t} label={`${type.label} illustration`} />
        <span>
          <i className="sd" style={{ background: seasonColor(index) }} />
          {type.label} · {formatMonths(season.m)}
        </span>
      </div>
      <div className="bd">
        <h5>
          {season.a} <PhotosLink query={`${place.n} ${season.a.split(/[:;]/)[0] ?? ''}`} />
        </h5>
        <p>
          <b>Money-can-buy:</b> {season.x}
        </p>
        <PriceRow price={season.pr} />
        <div className="an">
          <Wildlife animals={season.an} />
        </div>
      </div>
    </div>
  );
}

function Row({
  place,
  rank,
  filters,
  photos,
  sheets,
}: {
  place: Place;
  rank: number;
  filters: Filters;
  photos: Photos;
  sheets: SheetSource | null;
}) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const [near, setNear] = useState(false);
  const [urls, setUrls] = useState<ReadonlyMap<number, string>>(new Map());
  const el = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // Load this row's photo sheet only when the row comes near the screen.
  useEffect(() => {
    const node = el.current;
    if (node === null || near) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '800px 0px' },
    );
    io.observe(node);
    return () => {
      io.disconnect();
    };
  }, [near]);

  useEffect(() => {
    if (!near || sheets === null) return undefined;
    let active = true;
    const wanted = new Set(place.t.flatMap((a) => photos[photoKey(place.n, a[0])]?.[0] ?? []));
    for (const sheet of wanted) {
      sheets
        .load(sheet)
        .then((url) => {
          if (active) setUrls((m) => new Map(m).set(sheet, url));
        })
        .catch((e: unknown) => {
          console.warn('Could not load photos', e);
        });
    }
    return () => {
      active = false;
    };
  }, [near, sheets, place, photos]);

  // A new focus reorders the cards: start the row from its first card again (after React moved them).
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = 0;
  }, [focus]);

  const scroll = (dir: 1 | -1) => {
    const sc = scroller.current;
    sc?.scrollBy({ left: dir * sc.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <article className="row" ref={el}>
      <button
        type="button"
        className="hd"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <span className="rk">{rank}</span>
        <span className="nm">
          <b>{place.n}</b>
          <small>
            {REGIONS[place.r]}
            {place.s.length > 1 && <span className="ns"> · {place.s.length} seasons</span>} · trips from{' '}
            {usd(fromPrice(place))}
            {place.f === 1 && <span className="nf"> · do-not-travel</span>}
          </small>
        </span>
        <Strip place={place} filters={filters} />
        <span className="meta">
          <span className="w">{place.w}</span>
          <Cost tier={place.c} />
        </span>
      </button>
      <div
        className="sl"
        role="group"
        aria-label={`Seasons in ${place.n}: tap one to put its attractions first`}
      >
        {place.s.map((s, i) => (
          <button
            key={i}
            type="button"
            className={seasonMatches(place, s, filters) ? 'sk' : 'sk off'}
            aria-pressed={focus === i}
            onClick={() => {
              setFocus(focus === i ? null : i);
            }}
          >
            <i style={{ background: seasonColor(i) }} />
            <b>{formatMonths(s.m)}</b> {headline(s.a)}
          </button>
        ))}
      </div>
      <div className={focus === null ? 'tw' : 'tw focused'} data-focus={focus ?? ''}>
        <button
          type="button"
          className="nav p"
          aria-label="Previous things to do"
          onClick={() => {
            scroll(-1);
          }}
        >
          ‹
        </button>
        <div
          className="things"
          ref={scroller}
          tabIndex={0}
          aria-label={`Things to see and do in ${place.n}`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              scroll(e.key === 'ArrowRight' ? 1 : -1);
            }
          }}
        >
          {focusOrder(place.t, focus).map((a) => {
            const photo = photos[photoKey(place.n, a[0])];
            return (
              <AttractionCard
                key={a[0]}
                place={place}
                attraction={a}
                photo={photo}
                sheetUrl={photo === undefined ? undefined : urls.get(photo[0])}
                dim={focus !== null && !seasonsOf(a).includes(focus)}
              />
            );
          })}
        </div>
        <button
          type="button"
          className="nav n"
          aria-label="Next things to do"
          onClick={() => {
            scroll(1);
          }}
        >
          ›
        </button>
      </div>
      {open && (
        <div className="det">
          {place.s.map((s, i) => (
            <SeasonCard key={i} place={place} season={s} index={i} />
          ))}
        </div>
      )}
    </article>
  );
}

export interface RankedProps {
  readonly rankedPlaces: readonly { place: Place; rank: number }[];
  readonly filters: Filters;
  readonly photos: Photos;
  readonly sheets: SheetSource | null;
}

export function Ranked({ rankedPlaces, filters, photos, sheets }: RankedProps) {
  const shown = rankedPlaces.filter(({ place }) => placeMatches(place, filters));
  return (
    <>
      <div className="axis" aria-hidden="true">
        <span>#</span>
        <span>Place</span>
        <span className="m12">
          {MONTHS.map((m) => (
            <span key={m}>{m[0]}</span>
          ))}
        </span>
        <span className="wc">Wow · cost</span>
      </div>
      {shown.length === 0 ? (
        <p className="empty">Nothing matches these filters.</p>
      ) : (
        shown.map(({ place, rank }) => (
          <Row key={place.n} place={place} rank={rank} filters={filters} photos={photos} sheets={sheets} />
        ))
      )}
    </>
  );
}
