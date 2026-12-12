import type { Content, Place } from './types.ts';

/**
 * Fictional sample content for development builds and the regression screenshots. The real content is never in
 * this repository (docs/CONTENT.md); these places don't exist.
 */
const PLACES: readonly Place[] = [
  {
    n: 'Sample Highlands',
    r: 'AF',
    w: 96,
    c: 3,
    f: 0,
    s: [
      {
        t: 'wild',
        m: [7, 8, 9, 10],
        a: 'Sample migration river crossings on the open plains',
        x: 'Private fly-in camp with a dawn balloon flight',
        an: ['Lion', 'Leopard', 'Zebra', 'Crocodile'],
        pr: { d: 7, p: [2.5, 6, 16], n: 'incl. light-aircraft hops' },
      },
      {
        t: 'trek',
        m: [1, 2, 6, 7, 8, 9],
        a: 'Summit the sample volcano by its quiet northern route',
        x: 'Private crew with a heli-evac standby',
        an: ['Blue monkey', 'Raven'],
        pr: { d: 8, p: [2.2, 4, 9], n: '' },
      },
      {
        t: 'beach',
        m: [11, 12, 1, 2, 3],
        a: 'Dhow sailing between sample coral islands',
        x: 'Private dhow charter with a chef',
        an: ['Green turtle', 'Spinner dolphin'],
        pr: { d: 6, p: [1, 2.5, 8], n: '' },
      },
    ],
    t: [
      ['Great plains crossing', 'safari', [0]],
      ['Sunrise balloon', 'balloon', [0]],
      ['Crater rim walk', 'volcano', [1]],
      ['Summit night', 'peak', [1]],
      ['Old harbour town', 'oldtown', [0, 1, 2]],
      ['Coral atoll', 'island', [2]],
      ['Reef snorkelling', 'reef', [2]],
    ],
  },
  {
    n: 'Example Fjords',
    r: 'EU',
    w: 93,
    c: 3,
    f: 0,
    s: [
      {
        t: 'snow',
        m: [11, 12, 1],
        a: 'Snorkel with whales under the northern lights',
        x: 'Private expedition yacht',
        an: ['Orca', 'Humpback whale', 'Sea eagle'],
        pr: { d: 5, p: [1.5, 3.5, 12], n: '' },
      },
      {
        t: 'dive',
        m: [6, 7, 8],
        a: 'Midnight-sun cruise to the pack ice',
        x: 'Small expedition ship',
        an: ['Polar bear', 'Walrus', 'Puffin'],
        pr: { d: 10, p: [5, 9, 20], n: 'incl. the flight to the islands' },
      },
    ],
    t: [
      ['Aurora camp', 'aurora', [0]],
      ['Dog-sledding', 'polar', [0]],
      ['Whale snorkel', 'whale', [0]],
      ['Pack-ice cruise', 'glacier', [1]],
      ['Fjord kayaking', 'lake', [1]],
      ['Mountain railway', 'train', [0, 1]],
    ],
  },
  {
    n: 'Demo Isles',
    r: 'OC',
    w: 84,
    c: 2,
    f: 0,
    s: [
      {
        t: 'dive',
        m: [5, 6, 7, 8, 9, 10],
        a: 'Shark wall dives in the outer passes',
        x: 'Overwater villa and a private dive guide',
        an: ['Grey reef shark', 'Manta ray'],
        pr: { d: 7, p: [1.2, 3, 10], n: '' },
      },
    ],
    t: [
      ['Shark wall', 'reef', [0]],
      ['Lagoon villas', 'beach', [0]],
      ['Island hopping', 'boat', [0]],
    ],
  },
  {
    n: 'Placeholder Plateau',
    r: 'AS',
    w: 71,
    c: 1,
    f: 1,
    s: [
      {
        t: 'culture',
        m: [3, 4, 5, 9, 10],
        a: 'Silk-road cities and a desert yurt camp',
        x: 'Private historian guide',
        an: [],
        pr: { d: 8, p: [0.6, 1.5, 4], n: '' },
      },
      {
        t: 'desert',
        m: [4, 5],
        a: 'Camp beside a burning gas crater',
        x: 'Private desert expedition',
        an: ['Desert monitor', 'Gazelle'],
        pr: { d: 5, p: [0.8, 1.6, 3], n: '' },
      },
    ],
    t: [
      ['Blue-tiled square', 'dome', [0]],
      ['Bazaar street food', 'food', [0]],
      ['Burning crater', 'volcano', [1]],
      ['Yurt camp', 'dunes', [0, 1]],
    ],
  },
];

export const SAMPLE_CONTENT: Content = { places: PLACES, photos: {} };
