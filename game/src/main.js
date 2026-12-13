// Boot and the one loop: the world advances in fixed 1/60 s steps (several
// in a slow frame, none in a fast one), events the world queues become
// synthesised sound, and the renderer paints what is there.
//
// ?seed=N fixes the lagoon. ?shot=cover|fight|log|shop (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { createAudio } from './audio.js';
import { STEP } from './config.js';
import { attachInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
attachInput(canvas, renderer, world, audio);

const SOUNDS = {
  cast: () => audio.castWhoosh(),
  plop: () => audio.plop(),
  nibble: () => audio.nibble(),
  bite: () => audio.bite(),
  perfect: () => audio.perfect(),
  hook: () => audio.hook(),
  reel: () => audio.reelClick(),
  splash: () => audio.splash(false),
  snap: () => audio.snap(),
  escape: () => audio.escape(),
  coin: () => audio.coin(),
  buy: () => audio.buy(),
  deny: () => audio.deny(),
  catch: () => audio.catchFanfare(false),
  catchRare: () => audio.catchFanfare(true),
  dayend: () => audio.dayEnd(),
};

function drainEvents() {
  for (const name of world.state.events) {
    if (SOUNDS[name]) SOUNDS[name]();
  }
  world.state.events.length = 0;
}

let lastStatus = '';
function announce() {
  const s = world.state;
  const line = `${s.phase}: ${s.caught.length} fish caught, ${s.coins} coins, day worth ${s.totalWorth} coins.`;
  if (line !== lastStatus) {
    lastStatus = line;
    status.textContent = line;
  }
}

if (shot) {
  stageShot(world, shot);
  renderer.draw(world.state);
  window.__shotReady = true;
  // Keep repainting the staged scene (without simulating) so screenshot
  // tools always composite a finished frame.
  const repaint = () => {
    renderer.draw(world.state);
    requestAnimationFrame(repaint);
  };
  requestAnimationFrame(repaint);
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      world.update(STEP);
      accumulator -= STEP;
    }
    drainEvents();
    renderer.draw(world.state);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
