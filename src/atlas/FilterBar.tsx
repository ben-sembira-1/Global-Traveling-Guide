import { useEffect, useRef } from 'react';
import { REGIONS, TRIP_TYPES, type Region, type TripType } from '../content/types.ts';
import { MONTHS_FULL, type Filters } from './logic.ts';
import { TYPES } from './style.ts';

export type View = 'year' | 'ranked';

export interface FilterBarProps {
  readonly view: View;
  readonly onView: (v: View) => void;
  readonly filters: Filters;
  readonly onFilters: (f: Filters) => void;
  readonly count: string;
}

const VIEWS: readonly { id: View; label: string; panel: string }[] = [
  { id: 'year', label: 'The adventure year', panel: 'timeline' },
  { id: 'ranked', label: 'Every place, ranked', panel: 'list' },
];

export function FilterBar({ view, onView, filters, onFilters, count }: FilterBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  // The ranked list's month header sticks right under this bar, so its height is shared as --barh.
  useEffect(() => {
    const el = bar.current;
    if (el === null) return undefined;
    const ro = new ResizeObserver(() => {
      const sticky = getComputedStyle(el).position === 'sticky';
      document.documentElement.style.setProperty('--barh', `${String(sticky ? el.offsetHeight : 0)}px`);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  const set = (patch: Partial<Filters>) => {
    onFilters({ ...filters, ...patch });
  };
  const toggleType = (t: TripType) => {
    const types = new Set(filters.types);
    if (types.has(t)) types.delete(t);
    else types.add(t);
    set({ types });
  };
  return (
    <div className="bar" ref={bar}>
      <div className="wrap">
        <div
          className="tabs"
          role="tablist"
          aria-label="Views"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            onView(view === 'year' ? 'ranked' : 'year');
          }}
        >
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              id={`tab-${v.id}`}
              aria-controls={v.panel}
              aria-selected={view === v.id}
              tabIndex={view === v.id ? 0 : -1}
              onClick={() => {
                onView(v.id);
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search a country, adventure or animal (e.g. orca)"
          aria-label="Search"
          value={filters.query}
          onChange={(e) => {
            set({ query: e.target.value });
          }}
        />
        <select
          aria-label="Month"
          value={filters.month}
          onChange={(e) => {
            set({ month: Number(e.target.value) });
          }}
        >
          <option value={0}>Any month</option>
          {MONTHS_FULL.map((m, i) => (
            <option key={m} value={i + 1}>
              In season: {m}
            </option>
          ))}
        </select>
        <select
          aria-label="Region"
          value={filters.region}
          onChange={(e) => {
            set({ region: e.target.value as Region | '' });
          }}
        >
          <option value="">All regions</option>
          {Object.entries(REGIONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Cost"
          value={filters.cost}
          onChange={(e) => {
            set({ cost: Number(e.target.value) as Filters['cost'] });
          }}
        >
          <option value={0}>Any cost</option>
          <option value={1}>$ only</option>
          <option value={2}>Up to $$</option>
          <option value={3}>$$$ only</option>
        </select>
        <label className="chk">
          <input
            type="checkbox"
            checked={filters.hideAdvisories}
            onChange={(e) => {
              set({ hideAdvisories: e.target.checked });
            }}
          />{' '}
          Hide do-not-travel
        </label>
        <button
          type="button"
          className="reset"
          onClick={() => {
            onFilters({ query: '', month: 0, region: '', cost: 0, hideAdvisories: false, types: new Set() });
          }}
        >
          Reset
        </button>
        <span className="count">{count}</span>
        <div className="legend" role="group" aria-label="Trip types">
          {TRIP_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={filters.types.has(t)}
              onClick={() => {
                toggleType(t);
              }}
            >
              <i style={{ background: TYPES[t].color }} />
              {TYPES[t].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
