// Painting the lagoon: sky, sun, hills, water, pier and the angler.
// Everything is drawn from code — gradients, silhouettes and sparkle — and
// the whole scene's light follows the day: golden afternoon, ember dusk,
// then a starry night lit by the paper lantern on the pier.

import { ANGLER, FIELD } from './config.js';
import { drawFish } from './fishart.js';

function mix(a, b, t) {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
}
function rgb(c, alpha = 1) {
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
/** Colour stops across the day: [progress, colour] pairs, lerped. */
function ramp(stops, t) {
  for (let i = 1; i < stops.length; i += 1) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      return mix(c0, c1, (t - t0) / (t1 - t0));
    }
  }
  return stops[stops.length - 1][1];
}

const SKY_TOP = [[0, [92, 164, 214]], [0.45, [110, 140, 205]], [0.72, [88, 84, 150]], [1, [16, 22, 54]]];
const SKY_LOW = [[0, [255, 214, 150]], [0.45, [255, 170, 105]], [0.72, [240, 110, 90]], [1, [52, 48, 92]]];
const WATER_TOP = [[0, [64, 160, 178]], [0.45, [58, 138, 168]], [0.72, [62, 96, 140]], [1, [18, 40, 74]]];
const WATER_DEEP = [[0, [18, 92, 116]], [0.45, [16, 76, 106]], [0.72, [22, 54, 92]], [1, [6, 18, 42]]];
const HILL_FAR = [[0, [96, 140, 128]], [0.6, [84, 96, 110]], [1, [26, 34, 62]]];
const HILL_NEAR = [[0, [52, 104, 84]], [0.6, [46, 74, 78]], [1, [14, 26, 48]]];

export function sunPosition(dayProgress) {
  const t = Math.min(dayProgress, 1.08);
  return {
    x: 300 + t * 760,
    y: 150 + Math.pow(Math.max(0, t - 0.25), 1.6) * 560,
  };
}

/** The rod tip for the current aim angle and bend (0 straight, 1 fully loaded). */
export function rodTip(angle, bend) {
  const a = angle + bend * 0.55;
  return {
    x: ANGLER.handX + Math.cos(a) * ANGLER.rodLength,
    y: ANGLER.handY + Math.sin(a) * ANGLER.rodLength,
  };
}

export function drawScene(ctx, state) {
  const { width: W, height: H, waterY } = FIELD;
  const p = state.dayProgress;
  const time = state.time;
  const sun = sunPosition(p);

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, rgb(ramp(SKY_TOP, p)));
  sky.addColorStop(1, rgb(ramp(SKY_LOW, p)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, waterY + 2);

  drawStars(ctx, p, time);
  drawSun(ctx, sun, p);
  drawClouds(ctx, p, time);
  drawBirds(ctx, p, time);

  // Layered hills and the far shore.
  hillLayer(ctx, ramp(HILL_FAR, p), waterY, 150, 0.004, 1.7, time);
  hillLayer(ctx, ramp(HILL_NEAR, p), waterY, 92, 0.006, 4.2, time);
  ctx.fillStyle = rgb(mix(ramp(HILL_NEAR, p), [0, 0, 0], 0.25));
  ctx.fillRect(0, waterY - 14, W, 16);
  drawPineShore(ctx, p);

  // Water.
  const water = ctx.createLinearGradient(0, waterY, 0, H);
  water.addColorStop(0, rgb(ramp(WATER_TOP, p)));
  water.addColorStop(1, rgb(ramp(WATER_DEEP, p)));
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, W, H - waterY);

  drawSunGlitter(ctx, sun, p, time);
  drawAmbientFish(ctx, state);
  drawWaves(ctx, p, time);
  drawReeds(ctx, p, time);
  drawPierAndAngler(ctx, state);
  drawFireflies(ctx, p, time);
}

function drawStars(ctx, p, time) {
  if (p < 0.62) return;
  const alpha = Math.min(1, (p - 0.62) / 0.3);
  ctx.save();
  for (let i = 0; i < 110; i += 1) {
    const x = ((i * 379) % 1280) + Math.sin(i * 7.3) * 8;
    const y = ((i * 211) % 330) + 12;
    const tw = 0.55 + 0.45 * Math.sin(time * 2 + i * 1.7);
    ctx.fillStyle = `rgba(255,252,230,${alpha * tw * 0.9})`;
    const r = i % 9 === 0 ? 2.1 : 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crescent moon once the sun is gone.
  if (p > 0.8) {
    const ma = Math.min(1, (p - 0.8) / 0.15);
    ctx.fillStyle = `rgba(246,242,214,${ma})`;
    ctx.beginPath();
    ctx.arc(1120, 92, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(ramp(SKY_TOP, p), ma);
    ctx.beginPath();
    ctx.arc(1106, 84, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx, sun, p) {
  if (p > 0.97) return;
  const warm = Math.min(1, p * 1.4);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 230);
  glow.addColorStop(0, `rgba(255,${Math.round(226 - warm * 60)},150,0.85)`);
  glow.addColorStop(0.25, `rgba(255,${Math.round(190 - warm * 70)},110,0.4)`);
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgb(255,${Math.round(238 - warm * 70)},${Math.round(190 - warm * 90)})`;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, p, time) {
  const tint = ramp([[0, [255, 244, 224]], [0.6, [255, 196, 160]], [1, [70, 72, 110]]], p);
  ctx.save();
  const clouds = [
    { x: 180, y: 86, s: 1.15, v: 4 }, { x: 560, y: 58, s: 0.8, v: 6 },
    { x: 920, y: 110, s: 1.35, v: 3 }, { x: 1180, y: 66, s: 0.7, v: 7 },
    { x: 720, y: 150, s: 0.6, v: 5 },
  ];
  for (const c of clouds) {
    const x = ((c.x + time * c.v) % 1500) - 110;
    ctx.fillStyle = rgb(tint, 0.62);
    for (const [dx, dy, r] of [[0, 0, 30], [34, 7, 22], [-36, 9, 20], [14, -13, 21], [-16, -9, 17], [52, 13, 14], [-56, 15, 13]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * c.s, c.y + dy * c.s, r * c.s * 1.35, r * c.s * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = rgb(mix(tint, [210, 110, 90], 0.4), 0.22);
    ctx.beginPath();
    ctx.ellipse(x, c.y + 18 * c.s, 54 * c.s, 9 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, p, time) {
  if (p > 0.85) return;
  ctx.save();
  ctx.strokeStyle = `rgba(40,44,66,${0.65 * (1 - p)})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 290 + time * 26) % 1500) - 110;
    const y = 120 + i * 26 + Math.sin(time * 0.9 + i * 2.1) * 9;
    const flap = Math.sin(time * 7 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - flap);
    ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 13, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function hillLayer(ctx, colour, baseY, height, freq, phase) {
  ctx.fillStyle = rgb(colour);
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= FIELD.width; x += 16) {
    const y = baseY - height * (0.45 + 0.32 * Math.sin(x * freq + phase) + 0.23 * Math.sin(x * freq * 2.7 + phase * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawPineShore(ctx, p) {
  const colour = rgb(mix(ramp(HILL_NEAR, p), [0, 0, 0], 0.45));
  ctx.fillStyle = colour;
  for (let i = 0; i < 26; i += 1) {
    const x = 30 + i * 50 + Math.sin(i * 12.9) * 14;
    if (x < 330) continue; // keep the pier's backdrop clear
    const h = 34 + ((i * 37) % 30);
    const base = FIELD.waterY - 8;
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x - h * 0.3, base);
    ctx.lineTo(x + h * 0.3, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSunGlitter(ctx, sun, p, time) {
  if (p > 0.98) return;
  ctx.save();
  const rows = 26;
  for (let i = 0; i < rows; i += 1) {
    const y = FIELD.waterY + 8 + i * 9.4;
    const spread = 26 + i * 7;
    const wobble = Math.sin(time * 2.2 + i * 1.9) * 14;
    const alpha = (1 - i / rows) * 0.5 * (1 - p * 0.55);
    ctx.fillStyle = `rgba(255,${Math.round(214 - p * 70)},130,${alpha})`;
    const w = spread * (0.55 + 0.45 * Math.sin(time * 3.1 + i * 2.7));
    ctx.beginPath();
    ctx.ellipse(sun.x + wobble, y, Math.max(8, w), 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAmbientFish(ctx, state) {
  for (const f of state.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.length, {
      dir: f.dir, wiggle: state.time * 6 + f.phase, silhouette: true,
    });
  }
}

function drawWaves(ctx, p, time) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row += 1) {
    const y = FIELD.waterY + 16 + row * 34;
    ctx.strokeStyle = `rgba(255,255,255,${0.16 - row * 0.014})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 14) {
      const yy = y + Math.sin(x * 0.02 + time * 1.6 + row * 1.8) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Bright surface line where sky meets water.
  ctx.strokeStyle = `rgba(255,236,200,${0.55 * (1 - p * 0.6)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.waterY + 1);
  ctx.lineTo(FIELD.width, FIELD.waterY + 1);
  ctx.stroke();
  ctx.restore();
}

function drawReeds(ctx, p, time) {
  const colour = rgb(mix(ramp(HILL_NEAR, p), [0, 0, 0], 0.35));
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  const clumps = [366, 1236];
  for (const baseX of clumps) {
    for (let i = 0; i < 6; i += 1) {
      const x = baseX + (i - 2.5) * 9;
      const h = 74 + ((i * 29 + baseX) % 46);
      const sway = Math.sin(time * 1.3 + i * 0.9 + baseX) * 5;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.waterY + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, FIELD.waterY + 26 - h * 0.6, x + sway, FIELD.waterY + 26 - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x + sway, FIELD.waterY + 20 - h, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPierAndAngler(ctx, state) {
  const p = state.dayProgress;
  const deckY = ANGLER.deckY;
  const wood = mix([122, 82, 52], [40, 34, 52], p * 0.75);
  const woodDark = mix([88, 58, 38], [28, 24, 40], p * 0.75);

  // Reflection smudge under the pier.
  ctx.fillStyle = 'rgba(20,40,56,0.35)';
  ctx.beginPath();
  ctx.ellipse(150, FIELD.waterY + 46, 190, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Posts going into the water.
  ctx.fillStyle = rgb(woodDark);
  for (const x of [26, 118, 212, 298]) {
    ctx.fillRect(x, deckY, 16, FIELD.waterY + 74 - deckY);
  }
  // Deck planks.
  ctx.fillStyle = rgb(wood);
  ctx.fillRect(-8, deckY, 348, 15);
  ctx.fillStyle = rgb(woodDark);
  for (let x = 4; x < 340; x += 42) ctx.fillRect(x, deckY, 3, 15);
  ctx.fillRect(-8, deckY + 15, 348, 6);

  // Bucket and tackle box beside the angler.
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 26);
  ctx.lineTo(128, deckY - 26);
  ctx.lineTo(123, deckY);
  ctx.lineTo(101, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(94, deckY - 30, 36, 6);
  ctx.fillStyle = '#3f7d6b';
  ctx.fillRect(140, deckY - 18, 40, 18);
  ctx.fillStyle = '#2c5c4f';
  ctx.fillRect(140, deckY - 22, 40, 6);

  drawLantern(ctx, state);
  drawAngler(ctx, state);
}

function drawLantern(ctx, state) {
  const x = 318;
  const topY = 330;
  const p = state.dayProgress;
  ctx.strokeStyle = 'rgba(50,38,30,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, ANGLER.deckY);
  ctx.lineTo(x, topY);
  ctx.quadraticCurveTo(x, topY - 14, x - 22, topY - 12);
  ctx.stroke();
  const lit = 0.25 + p * 0.75 + state.levels.lantern * 0.12;
  const sway = Math.sin(state.time * 1.4) * 3;
  const lx = x - 24 + sway;
  const ly = topY + 12;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
  glow.addColorStop(0, `rgba(255,206,110,${0.55 * lit})`);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.round(226 - p * 20)},170,${0.75 + lit * 0.25})`;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,40,0.8)';
  ctx.lineWidth = 1.6;
  for (const dy of [-11, -4, 4, 11]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + dy, 15 - Math.abs(dy) * 0.45, 3.4, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(lx - 8, ly - 23, 16, 5);
  ctx.fillRect(lx - 8, ly + 18, 16, 5);
}

function drawAngler(ctx, state) {
  const { x, deckY, handX, handY } = ANGLER;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const lean = state.rodBend * 7;
  ctx.save();
  ctx.lineCap = 'round';

  // Legs and boots.
  ctx.strokeStyle = '#37455c';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x - 4, deckY - 52);
  ctx.lineTo(x - 12, deckY - 4);
  ctx.moveTo(x + 10, deckY - 52);
  ctx.lineTo(x + 20, deckY - 4);
  ctx.stroke();
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(x - 24, deckY - 8, 24, 8);
  ctx.fillRect(x + 10, deckY - 8, 26, 8);

  // Coat body, leaning into the fight.
  ctx.fillStyle = '#d96f32';
  ctx.beginPath();
  ctx.moveTo(x - 20, deckY - 46);
  ctx.quadraticCurveTo(x - 24 + lean, deckY - 104 + bob, x - 6 + lean, deckY - 118 + bob);
  ctx.quadraticCurveTo(x + 22 + lean, deckY - 112 + bob, x + 24, deckY - 46);
  ctx.quadraticCurveTo(x + 2, deckY - 38, x - 20, deckY - 46);
  ctx.fill();
  ctx.fillStyle = '#b9551f';
  ctx.fillRect(x - 20, deckY - 58, 44, 8);

  // Head with a wide-brim hat.
  const headX = x + 4 + lean;
  const headY = deckY - 134 + bob;
  ctx.fillStyle = '#f0bd93';
  ctx.beginPath();
  ctx.arc(headX, headY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 10, 30, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 16, 17, 12, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9551f';
  ctx.fillRect(headX - 17, headY - 16, 34, 5);

  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#d96f32';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 14 + lean, deckY - 104 + bob);
  ctx.quadraticCurveTo(handX - 26, handY + 16, handX - 6, handY + 4);
  ctx.stroke();
  ctx.strokeStyle = '#c25e28';
  ctx.beginPath();
  ctx.moveTo(x + 8 + lean, deckY - 92 + bob);
  ctx.quadraticCurveTo(handX - 30, handY + 34, handX - 20, handY + 18);
  ctx.stroke();
  ctx.fillStyle = '#f0bd93';
  ctx.beginPath();
  ctx.arc(handX - 4, handY + 3, 7, 0, Math.PI * 2);
  ctx.fill();

  // The rod itself: a tapered curve that bends under load.
  const tip = rodTip(state.rodAngle, state.rodBend);
  const midX = handX + Math.cos(state.rodAngle + state.rodBend * 0.22) * ANGLER.rodLength * 0.55;
  const midY = handY + Math.sin(state.rodAngle + state.rodBend * 0.22) * ANGLER.rodLength * 0.55;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 34, handY + 22);
  ctx.lineTo(handX, handY);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2e3a48';
  ctx.beginPath();
  ctx.arc(handX - 8, handY + 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d2dc';
  ctx.beginPath();
  ctx.arc(handX - 8, handY + 14, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFireflies(ctx, p, time) {
  if (p < 0.55) return;
  const alpha = Math.min(1, (p - 0.55) / 0.3);
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const x = 60 + ((i * 173) % 1160) + Math.sin(time * 0.7 + i * 2.4) * 26;
    const y = 380 + ((i * 97) % 130) + Math.cos(time * 0.9 + i * 1.8) * 14;
    const pulse = Math.max(0, Math.sin(time * 2.4 + i * 2.9));
    ctx.fillStyle = `rgba(255,236,150,${alpha * pulse * 0.85})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
