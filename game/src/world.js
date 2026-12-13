// The game's rules and state, with no drawing in it: casting, waiting for a
// bite, the tension fight, the catch log, coins, upgrades and the day clock.
// update() advances one fixed step and queues event names ('plop', 'bite',
// 'catch', ...) that the caller turns into sound.

import { ANGLER, FIELD, SPECIES, UPGRADES, statsFor } from './config.js';
import { range, weightedPick } from './random.js';
import { rodTip } from './scene.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', CHARGING: 'charging', FLYING: 'flying',
  WAITING: 'waiting', BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught',
  DAYEND: 'dayend',
};

const GRAVITY = 920;
const AIM_MIN = -1.18;
const AIM_MAX = -0.14;

export function createWorld(random) {
  const state = {
    phase: PHASE.TITLE,
    overlay: null, // null | 'shop' | 'log'
    time: 0,
    dayTime: 0,
    dayProgress: 0.08,
    dayOver: false,
    coins: 0,
    totalWorth: 0,
    streak: 0,
    bestStreak: 0,
    caught: [], // {species, kg, value, at}
    best: null,
    levels: { rod: 0, line: 0, bait: 0, lantern: 0 },
    stats: statsFor({ rod: 0, line: 0, bait: 0, lantern: 0 }),
    rodAngle: -0.72,
    rodBend: 0,
    power: 0,
    powerDir: 1,
    holding: false,
    bobber: { x: 0, y: 0, vx: 0, vy: 0 },
    castDepth: 0,
    waitTimer: 0,
    nibbleAt: [],
    biteTimer: 0,
    shadow: null, // the fish circling the bobber while waiting
    fish: null, // the hooked fish during the fight
    lastCatch: null,
    message: null, // {title, sub, t, color}
    ambient: [],
    particles: [],
    ripples: [],
    events: [],
    casts: 0,
    snaps: 0,
    escapes: 0,
    perfectStrikes: 0,
  };

  for (let i = 0; i < 8; i += 1) state.ambient.push(spawnAmbient(true));

  function spawnAmbient(anywhere) {
    const species = SPECIES[Math.floor(random() * SPECIES.length)];
    const dir = random() < 0.5 ? 1 : -1;
    return {
      species,
      x: anywhere ? range(random, 380, 1240) : (dir > 0 ? 340 : 1290),
      y: range(random, FIELD.waterY + 44, FIELD.height - 36),
      dir,
      speed: range(random, 14, 34),
      length: range(random, 46, 92) * species.size,
      phase: range(random, 0, Math.PI * 2),
    };
  }

  function emit(name) { state.events.push(name); }

  function say(title, sub = '', color = '#ffffff', seconds = 2.2) {
    state.message = { title, sub, color, t: seconds };
  }

  function startDay() {
    state.phase = PHASE.AIM;
    state.overlay = null;
    state.dayTime = 0;
    state.dayOver = false;
    state.coins = 0;
    state.totalWorth = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.caught = [];
    state.best = null;
    state.levels = { rod: 0, line: 0, bait: 0, lantern: 0 };
    state.stats = statsFor(state.levels);
    state.casts = 0;
    state.snaps = 0;
    state.escapes = 0;
    state.perfectStrikes = 0;
    state.fish = null;
    say('Last Light Lagoon', 'Hold to charge a cast — far water hides richer fish', '#ffe9b8', 3.4);
  }

  /** Which species takes the bait, given where and when it landed. */
  function rollSpecies() {
    const dusk = state.dayProgress;
    const weights = SPECIES.map((s) => {
      const depthGap = state.castDepth - s.depth;
      const depthMatch = 0.22 + Math.exp(-(depthGap * depthGap) / 0.055);
      const timeMatch = 1 + (s.dusk - 1) * Math.max(0, dusk - 0.35) * 1.6 * state.stats.nightFish;
      const baitMatch = s.rarity <= 9 ? state.stats.rareBoost : 1;
      return s.rarity * depthMatch * timeMatch * baitMatch;
    });
    return weightedPick(random, SPECIES, weights);
  }

  function beginWaiting() {
    state.phase = PHASE.WAITING;
    state.waitTimer = range(random, 2.4, 6.2) / state.stats.biteSpeed;
    const nibbles = 1 + Math.floor(random() * 3);
    state.nibbleAt = [];
    for (let i = 0; i < nibbles; i += 1) {
      state.nibbleAt.push(state.waitTimer * range(random, 0.25, 0.85));
    }
    state.nibbleAt.sort((a, b) => b - a);
    const species = rollSpecies();
    state.shadow = {
      species,
      x: state.bobber.x + range(random, -260, 260),
      y: FIELD.waterY + range(random, 52, 110),
      dir: 1,
      length: 64 * species.size,
      phase: range(random, 0, 6),
    };
  }

  function hookFish(perfectStrike = false) {
    const species = state.shadow ? state.shadow.species : rollSpecies();
    const kg = range(random, species.kg[0], species.kg[1]);
    const value = Math.round(kg * species.value);
    // A perfect strike — hooked within a blink of the plunge — stuns the
    // fish: it starts the fight already winded and the line starts calm.
    const winded = perfectStrike ? 0.68 : 1;
    if (perfectStrike) state.perfectStrikes += 1;
    state.fish = {
      species,
      kg,
      value,
      perfectStrike,
      distance: 0.45 + state.castDepth * 0.55,
      stamina: species.strength * (0.75 + kg * 0.16) * winded,
      maxStamina: species.strength * (0.75 + kg * 0.16),
      tension: perfectStrike ? 8 : 18,
      surge: 0, // >0 while surging
      surgeWarn: 0, // >0 while telegraphing
      nextSurge: range(random, 2.2, 3.8) / species.strength,
      leap: 0,
      nextLeap: range(random, 1.6, 3.4),
      x: state.bobber.x,
      y: FIELD.waterY + 70,
      wiggle: 0,
    };
    state.phase = PHASE.FIGHT;
    state.shadow = null;
    emit('hook');
    if (perfectStrike) emit('perfect');
    emit('splash');
    splash(state.bobber.x, FIELD.waterY, 26, 1);
    if (perfectStrike) {
      say('PERFECT STRIKE!', `${species.name} is stunned — reel while it is winded`, '#ffd34d', 1.9);
    } else {
      say('Hooked!', `${species.name} — hold to reel, ease off on surges`, '#bfe8ff', 1.8);
    }
  }

  function landCatch() {
    const fish = state.fish;
    const streakBonus = 1 + Math.min(state.streak, 5) * 0.1;
    const earned = Math.round(fish.value * streakBonus);
    const record = { species: fish.species, kg: fish.kg, value: earned, baseValue: fish.value };
    state.caught.push(record);
    state.lastCatch = record;
    state.coins += earned;
    state.totalWorth += earned;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    if (!state.best || earned > state.best.value) state.best = record;
    state.fish = null;
    state.phase = PHASE.CAUGHT;
    state.caughtTimer = 3.2;
    emit(fish.species.rarity <= 5 ? 'catchRare' : 'catch');
    emit('coin');
    splash(360, FIELD.waterY, 34, 1.3);
  }

  function loseFish(reason) {
    if (reason === 'snap') {
      state.snaps += 1;
      emit('snap');
      say('Line snapped!', 'Ease off when the tension needle hits red', '#ffb3a0', 2.4);
    } else {
      state.escapes += 1;
      emit('escape');
      say('It slipped the hook…', 'Keep steady pressure in the green', '#ffd9a0', 2.2);
    }
    state.streak = 0;
    state.fish = null;
    state.phase = PHASE.AIM;
    if (state.dayOver) endDay();
  }

  function endDay() {
    state.phase = PHASE.DAYEND;
    state.overlay = null;
    emit('dayend');
  }

  function splash(x, y, count, power) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x: x + range(random, -8, 8),
        y,
        vx: range(random, -90, 90) * power,
        vy: range(random, -260, -70) * power,
        life: range(random, 0.35, 0.8),
        t: 0,
        size: range(random, 1.6, 3.8),
      });
    }
    state.ripples.push({ x, y: y + 3, r: 6, t: 0, max: 64 * power });
  }

  // ---- player actions -----------------------------------------------------

  function press() {
    state.holding = true;
    if (state.overlay) return;
    switch (state.phase) {
      case PHASE.TITLE:
      case PHASE.DAYEND:
        startDay();
        break;
      case PHASE.AIM:
        state.phase = PHASE.CHARGING;
        state.power = 0;
        state.powerDir = 1;
        break;
      case PHASE.WAITING:
        // Struck too early: the shadow darts away and the wait restarts.
        emit('splash');
        splash(state.bobber.x, FIELD.waterY, 12, 0.6);
        say('Too soon!', 'Wait for the bobber to plunge and the ! to flash', '#ffd9a0', 1.6);
        state.waitTimer = range(random, 3.2, 6.5) / state.stats.biteSpeed;
        state.nibbleAt = [];
        break;
      case PHASE.BITE: {
        // Reaction time since the plunge: under 0.28 s is a perfect strike.
        const reaction = 0.95 - state.biteTimer;
        hookFish(reaction < 0.28);
        break;
      }
      case PHASE.CAUGHT:
        state.caughtTimer = Math.min(state.caughtTimer, 0.01);
        break;
      default:
        break;
    }
  }

  function release() {
    state.holding = false;
    if (state.phase !== PHASE.CHARGING) return;
    const tip = rodTip(state.rodAngle, 0);
    const speed = (430 + state.power * 760) * state.stats.castPower;
    state.bobber = {
      x: tip.x,
      y: tip.y,
      vx: Math.cos(state.rodAngle) * speed,
      vy: Math.sin(state.rodAngle) * speed,
    };
    state.phase = PHASE.FLYING;
    state.casts += 1;
    emit('cast');
  }

  function setAimAngle(angle) {
    if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGING) {
      state.rodAngle = Math.max(AIM_MIN, Math.min(AIM_MAX, angle));
    }
  }

  function toggleOverlay(name) {
    if (state.phase === PHASE.TITLE || state.phase === PHASE.DAYEND) return;
    state.overlay = state.overlay === name ? null : name;
    state.holding = false;
    if (state.phase === PHASE.CHARGING) state.phase = PHASE.AIM;
  }

  function buy(index) {
    const upgrade = UPGRADES[index];
    if (!upgrade) return;
    const level = state.levels[upgrade.id];
    if (level >= 3) { emit('deny'); return; }
    const price = upgrade.prices[level];
    if (state.coins < price) { emit('deny'); return; }
    state.coins -= price;
    state.levels[upgrade.id] = level + 1;
    state.stats = statsFor(state.levels);
    emit('buy');
    say(`${upgrade.name} upgraded`, upgrade.blurb[level], '#ffe9b8', 2);
  }

  // ---- simulation ---------------------------------------------------------

  function update(dt) {
    state.time += dt;
    if (state.message) {
      state.message.t -= dt;
      if (state.message.t <= 0) state.message = null;
    }
    updateAmbient(dt);
    updateParticles(dt);

    const frozen = state.overlay || state.phase === PHASE.TITLE || state.phase === PHASE.DAYEND;
    if (!frozen && state.phase !== PHASE.CAUGHT) {
      state.dayTime += dt;
      if (state.dayTime >= state.stats.daySeconds && !state.dayOver) {
        state.dayOver = true;
        if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGING) endDay();
        else say('Last light!', 'Land this one and the day is done', '#ffd9a0', 2.4);
      }
    }
    state.dayProgress = Math.min(1, 0.06 + 0.94 * (state.dayTime / state.stats.daySeconds));
    if (frozen) return;

    switch (state.phase) {
      case PHASE.AIM:
        state.rodBend += (0.04 + Math.sin(state.time * 1.8) * 0.02 - state.rodBend) * dt * 6;
        break;
      case PHASE.CHARGING: {
        state.power += state.powerDir * dt * 1.15;
        if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
        if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
        state.rodBend = 0.12 + state.power * 0.34;
        break;
      }
      case PHASE.FLYING: {
        const b = state.bobber;
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        state.rodBend += (0.05 - state.rodBend) * dt * 5;
        if (b.y >= FIELD.waterY + 4 && b.vy > 0) {
          b.y = FIELD.waterY + 4;
          state.castDepth = Math.max(0, Math.min(1, (b.x - 380) / 800));
          emit('plop');
          splash(b.x, FIELD.waterY, 16, 0.8);
          beginWaiting();
        } else if (b.x > FIELD.width + 40) {
          b.x = FIELD.width - 30;
          b.y = FIELD.waterY + 4;
          state.castDepth = 1;
          emit('plop');
          splash(b.x, FIELD.waterY, 16, 0.8);
          beginWaiting();
        }
        break;
      }
      case PHASE.WAITING: {
        state.rodBend += (0.1 - state.rodBend) * dt * 4;
        state.waitTimer -= dt;
        while (state.nibbleAt.length && state.waitTimer <= state.nibbleAt[state.nibbleAt.length - 1]) {
          state.nibbleAt.pop();
          state.nibbleDip = 0.32;
          emit('nibble');
          state.ripples.push({ x: state.bobber.x, y: FIELD.waterY + 5, r: 4, t: 0, max: 30 });
        }
        if (state.nibbleDip > 0) state.nibbleDip -= dt;
        updateShadow(dt);
        if (state.waitTimer <= 0) {
          state.phase = PHASE.BITE;
          state.biteTimer = 0.95;
          emit('bite');
          splash(state.bobber.x, FIELD.waterY, 20, 0.9);
        }
        break;
      }
      case PHASE.BITE: {
        state.biteTimer -= dt;
        updateShadow(dt);
        if (state.biteTimer <= 0) {
          emit('escape');
          say('Missed the bite!', 'Strike the moment the ! flashes', '#ffd9a0', 1.8);
          beginWaiting();
        }
        break;
      }
      case PHASE.FIGHT:
        updateFight(dt);
        break;
      case PHASE.CAUGHT: {
        state.rodBend += (0.06 - state.rodBend) * dt * 4;
        state.caughtTimer -= dt;
        if (state.caughtTimer <= 0) {
          if (state.dayOver) endDay();
          else state.phase = PHASE.AIM;
        }
        break;
      }
      default:
        break;
    }
  }

  function updateShadow(dt) {
    const s = state.shadow;
    if (!s) return;
    const targetX = state.bobber.x + Math.sin(state.time * 0.9 + s.phase) * 46;
    const dx = targetX - s.x;
    s.dir = dx >= 0 ? 1 : -1;
    s.x += Math.max(-1, Math.min(1, dx * dt * 1.6)) * 60 * dt * 2.2;
    s.y += Math.sin(state.time * 1.7 + s.phase) * 7 * dt;
  }

  function updateFight(dt) {
    const fish = state.fish;
    const limit = state.stats.tensionLimit;
    fish.wiggle += dt * (6 + fish.species.strength * 4);

    // Surge cycle: telegraph, then the fish runs and tension spikes.
    if (fish.surge > 0) {
      fish.surge -= dt;
    } else if (fish.surgeWarn > 0) {
      fish.surgeWarn -= dt;
      if (fish.surgeWarn <= 0) {
        fish.surge = range(random, 0.75, 1.15);
        emit('splash');
        splash(fish.x, FIELD.waterY, 18, 1);
      }
    } else {
      fish.nextSurge -= dt;
      if (fish.nextSurge <= 0) {
        fish.surgeWarn = 0.45;
        fish.nextSurge = range(random, 2.4, 4.2) / fish.species.strength;
      }
    }

    // Leaps: brief, spectacular, and they jerk the tension up.
    if (fish.leap > 0) {
      fish.leap -= dt;
      if (fish.leap <= 0) {
        emit('splash');
        splash(fish.x, FIELD.waterY, 22, 1.1);
      }
    } else {
      fish.nextLeap -= dt;
      if (fish.nextLeap <= 0 && fish.distance > 0.18) {
        fish.leap = 0.85;
        fish.nextLeap = range(random, 2.6, 4.6);
        fish.tension += 9 * fish.species.strength;
        emit('splash');
        splash(fish.x, FIELD.waterY, 16, 0.9);
      }
    }

    const surging = fish.surge > 0;
    if (state.holding) {
      const reelRate = (surging ? 0.028 : 0.145) * (1.15 - fish.species.strength * 0.22);
      fish.distance -= reelRate * dt;
      const strain = (24 + fish.species.strength * 20 + (surging ? 52 : 0)) * state.stats.tensionCalm;
      fish.tension += strain * dt;
      const inGreen = fish.tension > limit * 0.3 && fish.tension < limit * 0.88;
      if (inGreen && !surging) fish.stamina -= dt * 0.16;
      state.reelClickTimer = (state.reelClickTimer || 0) - dt;
      if (state.reelClickTimer <= 0) {
        state.reelClickTimer = 0.09;
        emit('reel');
      }
    } else {
      fish.tension -= 58 * dt;
      fish.distance += (surging ? 0.055 : 0.012) * dt;
      fish.stamina = Math.min(fish.maxStamina, fish.stamina + dt * 0.02);
    }
    fish.tension = Math.max(0, fish.tension);
    fish.distance = Math.min(1.05, fish.distance);
    state.rodBend = 0.14 + Math.min(1, fish.tension / limit) * 0.62;

    // Where the fish is drawn: distance maps across the lagoon, leaps arc out.
    fish.x = 350 + fish.distance * 800;
    const depthY = FIELD.waterY + 38 + fish.species.depth * 42;
    if (fish.leap > 0) {
      const t = 1 - fish.leap / 0.85;
      fish.y = FIELD.waterY + 10 - Math.sin(t * Math.PI) * 150;
      fish.tilt = Math.cos(t * Math.PI) * -0.85;
    } else {
      fish.y = depthY + Math.sin(state.time * 2.6 + fish.wiggle * 0.4) * 10;
      fish.tilt = Math.sin(state.time * 3.1) * 0.14;
    }

    if (fish.tension >= limit) { loseFish('snap'); return; }
    if (fish.distance >= 1.05) { loseFish('escape'); return; }
    if (fish.distance <= 0.02 || fish.stamina <= 0) landCatch();
  }

  function updateAmbient(dt) {
    for (let i = 0; i < state.ambient.length; i += 1) {
      const f = state.ambient[i];
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(state.time * 1.4 + f.phase) * 5 * dt;
      if (f.x < 320 || f.x > 1310) state.ambient[i] = spawnAmbient(false);
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.t += dt;
      p.vy += 640 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.t >= p.life) state.particles.splice(i, 1);
    }
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      const r = state.ripples[i];
      r.t += dt;
      r.r += dt * 56;
      if (r.r >= r.max) state.ripples.splice(i, 1);
    }
  }

  return { state, press, release, setAimAngle, toggleOverlay, buy, startDay, update, splash };
}
