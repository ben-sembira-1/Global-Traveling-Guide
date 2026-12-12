import type { Place, Price } from '../content/types.ts';
import { MONTHS, usd } from './logic.ts';
import { photosLink } from './style.ts';

export function Cost({ tier }: { tier: 1 | 2 | 3 }) {
  return (
    <span className="cost" title="Cost tier">
      {'$'.repeat(tier)}
      <i>{'$'.repeat(3 - tier)}</i>
    </span>
  );
}

export function PriceRow({ price }: { price: Price }) {
  const [min, std, lux] = price.p;
  return (
    <>
      <div className="pr">
        <span className="pd">{price.d} days, per person</span>
        <span>
          <b>{usd(min)}</b>
          <small>Min</small>
        </span>
        <span>
          <b>{usd(std)}</b>
          <small>Standard</small>
        </span>
        <span className="lux">
          <b>{usd(lux)}</b>
          <small>Luxury</small>
        </span>
      </div>
      {price.n !== '' && <div className="pn">{price.n}</div>}
    </>
  );
}

export function Wildlife({ animals }: { animals: readonly string[] }) {
  if (animals.length === 0) return <span className="lbl">No headline wildlife this season</span>;
  return (
    <>
      {animals.map((a) => (
        <a key={a} href={photosLink(`${a.replace(/\s*\(.*?\)/g, '')} animal`)} target="_blank" rel="noopener">
          {a}
        </a>
      ))}
    </>
  );
}

export function PhotosLink({ query }: { query: string }) {
  return (
    <a className="ph" href={photosLink(query)} target="_blank" rel="noopener">
      Photos ↗
    </a>
  );
}

export function AdvisoryFlag({ place }: { place: Place }) {
  if (place.f !== 1) return null;
  return (
    <span className="warn" title="U.S. State Department Level 4, mid-2026">
      Do-not-travel advisory
    </span>
  );
}

/** A 12-month strip with the season's months filled in its colour. */
export function MiniStrip({
  months,
  color,
  label,
}: {
  months: readonly number[];
  color: string;
  label: string;
}) {
  return (
    <div className="mini" aria-label={label} role="img">
      {MONTHS.map((m, i) => (
        <span key={m} style={months.includes(i + 1) ? { background: color } : undefined} />
      ))}
      {MONTHS.map((m) => (
        <em key={m}>{m[0]}</em>
      ))}
    </div>
  );
}
