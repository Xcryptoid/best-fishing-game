// Drawing only: the world's state in, pixels out. The 1280x720 playfield is
// scaled to fit the window and centred; the margin takes the dusk colour.
// The scene painter lays down sky and water, then this file adds the line,
// the bobber, the fish on the hook, splashes, and the HUD on top.

import { ANGLER, FIELD } from './config.js';
import { drawFish } from './fishart.js';
import { drawCatchCard, drawDayEnd, drawHud, drawLog, drawShop, drawTitle } from './hud.js';
import { drawScene, rodTip } from './scene.js';
import { PHASE } from './world.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#101c2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, FIELD.width, FIELD.height);
    ctx.clip();

    drawScene(ctx, state);
    drawRipples(ctx, state);
    if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGING) drawAimGuide(ctx, state);
    drawLineAndBobber(ctx, state);
    if (state.shadow && (state.phase === PHASE.WAITING || state.phase === PHASE.BITE)) {
      const s = state.shadow;
      drawFish(ctx, s.species, s.x, s.y, s.length, {
        dir: s.dir, wiggle: state.time * 6 + s.phase, silhouette: true,
      });
    }
    if (state.phase === PHASE.FIGHT && state.fish) drawHookedFish(ctx, state);
    drawParticles(ctx, state);
    if (state.phase === PHASE.BITE) drawBiteMark(ctx, state);

    if (state.phase === PHASE.TITLE) drawTitle(ctx, state);
    else if (state.phase === PHASE.DAYEND) drawDayEnd(ctx, state);
    else {
      drawHud(ctx, state);
      if (state.phase === PHASE.CAUGHT) drawCatchCard(ctx, state);
      if (state.overlay === 'shop') drawShop(ctx, state);
      if (state.overlay === 'log') drawLog(ctx, state);
    }
    ctx.restore();
  }

  /** Convert a pointer position in window pixels to playfield coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = rect.left + (rect.width - FIELD.width * scale) / 2;
    const oy = rect.top + (rect.height - FIELD.height * scale) / 2;
    return { x: (clientX - ox) / scale, y: (clientY - oy) / scale };
  }

  return { draw, toField };
}

function drawAimGuide(ctx, state) {
  // Dotted arc showing where this cast would land, brighter while charging.
  const tip = rodTip(state.rodAngle, state.rodBend);
  const power = state.phase === PHASE.CHARGING ? state.power : 0.45;
  const speed = (430 + power * 760) * state.stats.castPower;
  let x = tip.x;
  let y = tip.y;
  let vx = Math.cos(state.rodAngle) * speed;
  let vy = Math.sin(state.rodAngle) * speed;
  ctx.save();
  ctx.fillStyle = state.phase === PHASE.CHARGING ? 'rgba(255,233,168,0.95)' : 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 42; i += 1) {
    const dt = 0.045;
    vy += 920 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y >= FIELD.waterY) {
      ctx.strokeStyle = 'rgba(255,233,168,0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.waterY + 4, 17, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state.rodAngle, state.rodBend);
  ctx.save();
  ctx.strokeStyle = 'rgba(245,248,250,0.9)';
  ctx.lineWidth = 1.8;

  if (state.phase === PHASE.FLYING || state.phase === PHASE.WAITING || state.phase === PHASE.BITE) {
    const b = state.bobber;
    const bobY = state.phase === PHASE.FLYING
      ? b.y
      : FIELD.waterY + 3 + Math.sin(state.time * 2.4) * 2.6 - (state.nibbleDip > 0 ? 7 : 0)
        - (state.phase === PHASE.BITE ? 13 : 0);
    // Line with a gentle sag when it rests on the water.
    const sag = state.phase === PHASE.FLYING ? 6 : 46;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, bobY) + sag, b.x, bobY);
    ctx.stroke();
    // Bobber: red top, white belly, little antenna.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a2a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x, bobY - 8);
    ctx.lineTo(b.x, bobY - 17);
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(b.x, bobY - 19, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.phase === PHASE.FIGHT && state.fish) {
    const fish = state.fish;
    const fishLength = 118 * fish.species.size * (0.8 + fish.kg * 0.07);
    const mouthX = fish.x - fishLength * 0.44;
    const mouthY = fish.y + fishLength * 0.06;
    const taut = Math.min(1, fish.tension / state.stats.tensionLimit);
    const sag = 52 * (1 - taut) + 4;
    ctx.strokeStyle = taut > 0.9 ? 'rgba(255,120,100,0.95)' : 'rgba(245,248,250,0.92)';
    ctx.lineWidth = 1.8 + taut * 0.9;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + sag, mouthX, mouthY);
    ctx.stroke();
  } else if (state.phase === PHASE.AIM || state.phase === PHASE.CHARGING || state.phase === PHASE.TITLE) {
    // Idle lure dangling from the rod tip.
    const sway = Math.sin(state.time * 1.9) * 7;
    const lx = tip.x + sway;
    const ly = tip.y + 52;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 30, lx, ly);
    ctx.stroke();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(lx, ly + 5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lx, ly + 8, 6.5, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawHookedFish(ctx, state) {
  const fish = state.fish;
  const length = 118 * fish.species.size * (0.8 + fish.kg * 0.07);
  // White water churn around a fighting fish near the surface.
  if (fish.leap <= 0 && fish.y < FIELD.waterY + 96) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 7; i += 1) {
      const x = fish.x - 60 + i * 20 + Math.sin(state.time * 9 + i * 2.2) * 7;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.waterY + 5, 13, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  drawFish(ctx, fish.species, fish.x, fish.y, length, {
    dir: -1, wiggle: fish.wiggle, tilt: fish.tilt,
  });
  if (fish.surgeWarn > 0) {
    ctx.save();
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText('!', fish.x, fish.y - length * 0.42);
    ctx.restore();
  }
}

function drawBiteMark(ctx, state) {
  const b = state.bobber;
  const bounce = Math.abs(Math.sin(state.time * 14)) * 12;
  ctx.save();
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(120,30,16,0.9)';
  const y = FIELD.waterY - 66 - bounce;
  ctx.strokeText('!', b.x, y);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText('!', b.x, y);
  ctx.restore();
}

function drawParticles(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(240,250,255,0.92)';
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRipples(ctx, state) {
  ctx.save();
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.r / r.max)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
