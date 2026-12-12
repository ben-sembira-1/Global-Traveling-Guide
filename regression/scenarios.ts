import type { Page } from '@playwright/test';

/**
 * The regression list: every PR is screenshotted in each scenario, in each layout, and compared with `master`
 * before it is marked ready for review (see docs/REGRESSION.md). Keep this list up to date when UI states are
 * added or change. Development builds show the built-in sample content, never the real content.
 */

export interface Layout {
  readonly id: 'desktop' | 'phone';
  readonly title: string;
  readonly width: number;
  readonly height: number;
}

export const LAYOUTS: readonly Layout[] = [
  { id: 'desktop', title: 'Desktop', width: 1440, height: 900 },
  { id: 'phone', title: 'Phone', width: 390, height: 844 },
];

/** The state can't be shown in this version (e.g. `master` before the feature existed). */
export class NotApplicable extends Error {}

/** Version-tolerant UI actions used by the scenarios. */
export class Ui {
  readonly page: Page;
  readonly layout: Layout;

  constructor(page: Page, layout: Layout) {
    this.page = page;
    this.layout = layout;
  }

  /** The first element matching the locator, or NotApplicable if this version doesn't have it. */
  private async need(locator: ReturnType<Page['locator']>, what: string) {
    if ((await locator.count()) === 0) throw new NotApplicable(`no ${what}`);
    return locator.first();
  }

  async tab(name: 'year' | 'ranked'): Promise<void> {
    const label = name === 'year' ? 'The adventure year' : 'Every place, ranked';
    await (await this.need(this.page.getByRole('tab', { name: label }), `${label} tab`)).click();
  }

  async month(value: string): Promise<void> {
    await (await this.need(this.page.getByLabel('Month'), 'month filter')).selectOption(value);
  }

  async tripType(label: string): Promise<void> {
    const chips = this.page.getByRole('group', { name: 'Trip types' }).getByRole('button', { name: label });
    await (await this.need(chips, `${label} filter`)).click();
  }

  /** Scrolls an element to the top of the page, under the sticky filter bar. */
  async scrollTo(selector: string, what: string): Promise<void> {
    const el = await this.need(this.page.locator(selector), what);
    await el.evaluate((node) => {
      const bar = document.querySelector('.bar');
      const top =
        node.getBoundingClientRect().top + window.scrollY - (bar?.getBoundingClientRect().height ?? 0);
      window.scrollTo(0, top - 8);
    });
  }

  async openRow(index: number): Promise<void> {
    const row = await this.need(this.page.locator('.row .hd').nth(index), `row ${String(index)}`);
    await row.click();
  }

  async focusSeason(row: number, season: number): Promise<void> {
    const key = await this.need(this.page.locator('.row').nth(row).locator('.sk').nth(season), 'season key');
    await key.click();
  }
}

export interface Scenario {
  readonly id: string;
  readonly title: string;
  readonly run: (ui: Ui) => Promise<void>;
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'year-top',
    title: 'Top of the page: trip types and the adventure year tab',
    run: () => Promise.resolve(),
  },
  {
    id: 'year-timeline',
    title: 'The adventure year: first month of the timeline',
    run: async (ui) => {
      await ui.tab('year');
      await ui.scrollTo('#timeline .mhead', 'timeline');
    },
  },
  {
    id: 'month-filter',
    title: 'The adventure year filtered to July',
    run: async (ui) => {
      await ui.month('7');
      await ui.scrollTo('#timeline .mhead', 'timeline');
    },
  },
  {
    id: 'type-filter',
    title: 'Diving & ocean trips only',
    run: async (ui) => {
      await ui.tripType('Diving & ocean');
      await ui.scrollTo('#timeline .mhead', 'timeline');
    },
  },
  {
    id: 'ranked',
    title: 'Every place, ranked',
    run: async (ui) => {
      await ui.tab('ranked');
      await ui.scrollTo('#list .axis', 'ranked list');
    },
  },
  {
    id: 'season-focus',
    title: 'Ranked: second season of the first place focused',
    run: async (ui) => {
      await ui.tab('ranked');
      await ui.focusSeason(0, 1);
      await ui.scrollTo('#list .row', 'ranked list');
    },
  },
  {
    id: 'row-open',
    title: 'Ranked: first place opened (trips, prices, wildlife)',
    run: async (ui) => {
      await ui.tab('ranked');
      await ui.openRow(0);
      await ui.scrollTo('#list .row .det', 'opened row');
    },
  },
];
