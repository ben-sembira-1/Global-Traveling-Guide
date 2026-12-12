import '@testing-library/jest-dom/vitest';

/** jsdom has no layout observers; the site only uses them for loading photos and measuring the sticky bar. */
class NoObserver {
  observe(): void {
    return undefined;
  }
  disconnect(): void {
    return undefined;
  }
  unobserve(): void {
    return undefined;
  }
}
vi.stubGlobal('IntersectionObserver', NoObserver);
vi.stubGlobal('ResizeObserver', NoObserver);
