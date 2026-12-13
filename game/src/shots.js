// The screenshot scenes behind ?shot=cover|fight|log|shop. Each one stages
// a real moment of the game — same state, same renderer, no mock-ups — at a
// fixed time of day with a seeded lagoon, so the frame is repeatable: the
// cover's leaping legendary, a surging reeling fight, the catch log that
// shows what the day was worth, and the tackle shop.

import { FIELD, SPECIES, statsFor } from './config.js';
import { PHASE } from './world.js';

function record(speciesId, kg, value) {
  return { species: SPECIES.find((s) => s.id === speciesId), kg, value, baseValue: value };
}

const DAY_SO_FAR = [
  record('perch', 0.92, 28),
  record('carp', 2.64, 90),
  record('trout', 1.47, 85),
  record('perch', 1.18, 35),
  record('koi', 3.21, 353),
  record('eel', 1.86, 123),
  record('moonfin', 2.04, 337),
];

function stageDay(world, { progress, coins, caughtCount, streak = 0, levels = null }) {
  const state = world.state;
  world.startDay();
  if (levels) {
    state.levels = levels;
    state.stats = statsFor(levels);
  }
  state.caught = DAY_SO_FAR.slice(0, caughtCount);
  state.totalWorth = state.caught.reduce((sum, r) => sum + r.value, 0);
  state.best = state.caught.reduce((best, r) => (!best || r.value > best.value ? r : best), null);
  state.coins = coins;
  state.streak = streak;
  state.bestStreak = Math.max(streak, 3);
  state.dayTime = ((progress - 0.06) / 0.94) * state.stats.daySeconds;
  state.dayProgress = progress;
  state.time = 14.6;
  state.message = null;
  return state;
}

function stageFight(world, { speciesId, kg, distance, tensionFrac, leap, surge }) {
  const state = world.state;
  const species = SPECIES.find((s) => s.id === speciesId);
  state.phase = PHASE.FIGHT;
  state.rodAngle = -0.78;
  state.castDepth = 0.9;
  state.fish = {
    species,
    kg,
    value: Math.round(kg * species.value),
    distance,
    stamina: species.strength * 0.6,
    maxStamina: species.strength,
    tension: state.stats.tensionLimit * tensionFrac,
    surge: surge ? 0.8 : 0,
    surgeWarn: 0,
    nextSurge: 3,
    leap: leap ? 0.42 : 0,
    nextLeap: 3,
    x: 350 + distance * 800,
    y: leap ? FIELD.waterY - 118 : FIELD.waterY + 66,
    tilt: leap ? -0.55 : 0.1,
    wiggle: 2.4,
  };
  state.rodBend = 0.14 + tensionFrac * 0.62;
  world.splash(state.fish.x - 40, FIELD.waterY, 30, 1.2);
  world.splash(state.fish.x + 50, FIELD.waterY, 18, 0.9);
  // Age the splash a touch so droplets hang in the air in the still frame.
  for (const p of state.particles) {
    p.t = 0.16;
    p.x += p.vx * 0.16;
    p.y += p.vy * 0.16 + 8;
  }
  return state;
}

export function stageShot(world, name) {
  if (name === 'cover') {
    const state = stageDay(world, { progress: 0.54, coins: 486, caughtCount: 6, streak: 3 });
    stageFight(world, {
      speciesId: 'lantern', kg: 5.8, distance: 0.58, tensionFrac: 0.62, leap: true, surge: false,
    });
    state.message = {
      title: 'Gilded Lanternfish!',
      sub: 'A legendary bite at last light — do not let the line snap',
      color: '#ffd34d',
      t: 99,
    };
  } else if (name === 'fight') {
    const state = stageDay(world, { progress: 0.36, coins: 212, caughtCount: 4, streak: 2 });
    stageFight(world, {
      speciesId: 'trout', kg: 2.3, distance: 0.66, tensionFrac: 0.9, leap: false, surge: true,
    });
    state.message = {
      title: 'Ember Trout on the line!',
      sub: 'It surges — ease off, then reel while it rests',
      color: '#ffb35c',
      t: 99,
    };
  } else if (name === 'log') {
    const state = stageDay(world, { progress: 0.74, coins: 618, caughtCount: 7, streak: 4 });
    state.phase = PHASE.AIM;
    state.overlay = 'log';
    state.rodAngle = -0.66;
  } else if (name === 'shop') {
    const state = stageDay(world, {
      progress: 0.68,
      coins: 342,
      caughtCount: 7,
      streak: 4,
      levels: { rod: 1, line: 1, bait: 0, lantern: 1 },
    });
    state.phase = PHASE.AIM;
    state.overlay = 'shop';
    state.rodAngle = -0.66;
  }
}
