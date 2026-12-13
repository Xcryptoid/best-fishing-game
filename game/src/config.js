// Last Light Lagoon — every tuning number, species and upgrade in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720, waterY: 468 };
export const STEP = 1 / 60;

/** One fishing day, in seconds of play. The sun crosses the sky over this. */
export const DAY_SECONDS = 240;

/** Where the angler stands and where the rod pivots, in logical pixels. */
export const ANGLER = { x: 196, deckY: 438, handX: 238, handY: 386, rodLength: 168 };

/**
 * The lagoon's fish. `rarity` is a relative draw weight before bait, depth
 * and time-of-day modifiers. `depth` is the cast distance (0 near, 1 far)
 * the species prefers; `dusk` is how much likelier it gets as the sun sets.
 * `strength` scales the reeling fight; `value` is coins per kilogram.
 */
export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', rarity: 30, kg: [0.1, 0.4], value: 22, strength: 0.35,
    depth: 0.15, dusk: 0.6, body: '#b8c9a3', belly: '#eef3df', fin: '#7d9b6a', pattern: 'plain', size: 0.55 },
  { id: 'perch', name: 'Sunperch', rarity: 26, kg: [0.4, 1.4], value: 30, strength: 0.55,
    depth: 0.35, dusk: 0.8, body: '#e8a13c', belly: '#ffe3ae', fin: '#c96a1e', pattern: 'stripes', size: 0.8 },
  { id: 'carp', name: 'Copper Carp', rarity: 18, kg: [1.2, 4.5], value: 34, strength: 0.85,
    depth: 0.55, dusk: 1.0, body: '#b56a35', belly: '#f2c894', fin: '#8a4a20', pattern: 'scales', size: 1.1 },
  { id: 'trout', name: 'Ember Trout', rarity: 11, kg: [0.8, 2.8], value: 58, strength: 1.0,
    depth: 0.65, dusk: 1.1, body: '#d95436', belly: '#ffd9b0', fin: '#93301c', pattern: 'spots', size: 0.95 },
  { id: 'eel', name: 'Mist Eel', rarity: 8, kg: [0.9, 3.2], value: 66, strength: 1.15,
    depth: 0.75, dusk: 1.6, body: '#5d7d8c', belly: '#cfe0e4', fin: '#3d5a68', pattern: 'eel', size: 1.25 },
  { id: 'koi', name: 'Glass Koi', rarity: 5, kg: [1.5, 5.0], value: 110, strength: 1.25,
    depth: 0.8, dusk: 1.3, body: '#f4ead8', belly: '#ffffff', fin: '#e07840', pattern: 'koi', size: 1.15 },
  { id: 'moonfin', name: 'Moonfin', rarity: 3.2, kg: [1.0, 3.6], value: 165, strength: 1.45,
    depth: 0.88, dusk: 2.6, body: '#7d8fd4', belly: '#e6ebff', fin: '#4a5aa8', pattern: 'glow', size: 1.05 },
  { id: 'lantern', name: 'Gilded Lanternfish', rarity: 1.4, kg: [2.5, 7.5], value: 240, strength: 1.7,
    depth: 0.95, dusk: 2.2, body: '#f2b63c', belly: '#fff0c0', fin: '#d47f16', pattern: 'glow', size: 1.35 },
];

/** Rarity label and colour shown on the catch card, derived from draw weight. */
export function rarityOf(species) {
  if (species.rarity <= 2) return { label: 'LEGENDARY', color: '#ffd34d' };
  if (species.rarity <= 4) return { label: 'EPIC', color: '#c792ff' };
  if (species.rarity <= 9) return { label: 'RARE', color: '#6fc3ff' };
  if (species.rarity <= 20) return { label: 'UNCOMMON', color: '#8fe388' };
  return { label: 'COMMON', color: '#cfd8dc' };
}

/**
 * The tackle shop: four upgrade tracks, three levels each. Prices are in
 * coins; the day pauses while the shop is open so browsing is free.
 */
export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', icon: 'rod', prices: [60, 140, 300],
    blurb: ['Cast farther, reel steadier', 'Longer casts, calmer tension', 'Master rod: huge casts'] },
  { id: 'line', name: 'Braided Line', icon: 'line', prices: [50, 120, 260],
    blurb: ['Tension limit +25%', 'Tension limit +55%', 'Nearly unbreakable'] },
  { id: 'bait', name: 'Honey Bait', icon: 'bait', prices: [45, 110, 240],
    blurb: ['Rare fish bite sooner', 'Rarer fish, faster bites', 'The lagoon cannot resist'] },
  { id: 'lantern', name: 'Paper Lantern', icon: 'lantern', prices: [70, 160, 340],
    blurb: ['Day lasts 40s longer', 'Day lasts 90s longer', 'Fish deep into the night'] },
];

/** Derived stats for a set of upgrade levels (each 0..3). */
export function statsFor(levels) {
  return {
    castPower: 1 + levels.rod * 0.22,
    tensionCalm: 1 - levels.rod * 0.16,
    tensionLimit: 100 * (1 + [0, 0.25, 0.55, 1.0][levels.line]),
    rareBoost: 1 + levels.bait * 0.9,
    biteSpeed: 1 + levels.bait * 0.35,
    daySeconds: DAY_SECONDS + [0, 40, 90, 150][levels.lantern],
    nightFish: 1 + levels.lantern * 0.5,
  };
}

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const TITLE_FONT = 'Georgia, "Times New Roman", serif';
