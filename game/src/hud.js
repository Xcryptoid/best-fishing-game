// Heads-up display and panels: the top bar (coins, catches, day clock),
// the tension meter during a fight, the catch card, the tackle shop, the
// catch log, the title screen and the end-of-day reckoning. Text is kept
// large and high-contrast so the game reads at a glance.

import { FIELD, FONT, SPECIES, TITLE_FONT, UPGRADES, rarityOf } from './config.js';
import { drawFish } from './fishart.js';
import { PHASE } from './world.js';

function panel(ctx, x, y, w, h, radius = 18, fill = 'rgba(16,30,46,0.82)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,160,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 'bold', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f6c945';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c98f16';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '¢', x, y + 1, r * 1.15, '#8a5c08', 'center');
}

export function drawHud(ctx, state) {
  // Top-left: coins and catch count.
  panel(ctx, 18, 16, 356, 58, 16);
  coinIcon(ctx, 48, 45, 13);
  text(ctx, `${state.coins}`, 70, 46, 30, '#ffe9a8');
  ctx.font = `bold 30px ${FONT}`;
  const coinsW = ctx.measureText(`${state.coins}`).width;
  text(ctx, 'coins', 78 + coinsW, 50, 17, '#b9c9d6', 'left', 'normal');
  drawFish(ctx, SPECIES[1], 206, 45, 46, { wiggle: state.time * 5 });
  text(ctx, `× ${state.caught.length} caught`, 240, 46, 24, '#ffffff');

  // Top-centre: the day clock — a sun sliding along its arc.
  panel(ctx, 486, 16, 308, 58, 16);
  const remain = Math.max(0, state.stats.daySeconds - state.dayTime);
  const mm = Math.floor(remain / 60);
  const ss = Math.floor(remain % 60);
  const clock = state.dayOver ? 'last light' : `${mm}:${String(ss).padStart(2, '0')} of daylight`;
  text(ctx, clock, 640, 34, 21, state.dayOver ? '#ffb3a0' : '#ffe9b8', 'center');
  // Daylight bar: the sun-dot slides right as the day burns down.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(522, 52, 236, 9, 5);
  ctx.fill();
  const dayGrad = ctx.createLinearGradient(522, 0, 758, 0);
  dayGrad.addColorStop(0, '#ffd34d');
  dayGrad.addColorStop(0.7, '#ff9a5c');
  dayGrad.addColorStop(1, '#7d8fd4');
  ctx.fillStyle = dayGrad;
  ctx.beginPath();
  ctx.roundRect(522, 52, Math.max(9, 236 * Math.min(1, state.dayProgress)), 9, 5);
  ctx.fill();
  ctx.fillStyle = state.dayProgress > 0.85 ? '#e8ecff' : '#ffe9a8';
  ctx.beginPath();
  ctx.arc(522 + 236 * Math.min(1, state.dayProgress), 56, 8, 0, Math.PI * 2);
  ctx.fill();

  // Top-right: streak and panel hints.
  panel(ctx, 944, 16, 318, 58, 16);
  if (state.streak >= 2) {
    text(ctx, `Streak ×${state.streak}`, 968, 46, 25, '#ffb35c');
    text(ctx, `+${Math.min(state.streak, 5) * 10}% coins`, 1242, 46, 20, '#ffd9a0', 'right');
  } else {
    text(ctx, `Day's worth ${state.totalWorth}¢`, 968, 46, 23, '#cfe8ff');
    text(ctx, '[B] Shop  [L] Log', 1242, 46, 18, '#b9c9d6', 'right', 'normal');
  }

  drawPrompt(ctx, state);
  if (state.phase === PHASE.FIGHT) drawTensionMeter(ctx, state);
  if (state.phase === PHASE.CHARGING) drawPowerMeter(ctx, state);
  if (state.message && state.phase !== PHASE.TITLE) drawMessage(ctx, state);
}

function drawPrompt(ctx, state) {
  let hint = null;
  if (state.overlay === 'shop') hint = 'Click a card or press 1–4 to buy · B to close';
  else if (state.overlay === 'log') hint = 'L to close the log';
  else if (state.phase === PHASE.AIM) hint = 'Aim with mouse or ← → · HOLD to charge the cast · [B] Shop · [L] Log';
  else if (state.phase === PHASE.WAITING) hint = 'Watch the bobber… strike only when it plunges';
  else if (state.phase === PHASE.BITE) hint = 'STRIKE! Click or press SPACE now!';
  if (!hint) return;
  const urgent = state.phase === PHASE.BITE;
  ctx.font = `bold 23px ${FONT}`;
  const w = ctx.measureText(hint).width + 44;
  panel(ctx, 640 - w / 2, FIELD.height - 58, w, 42, 21,
    urgent ? 'rgba(150,40,24,0.88)' : 'rgba(16,30,46,0.72)');
  text(ctx, hint, 640, FIELD.height - 36, 23, urgent ? '#fff3d6' : '#e8f2f8', 'center');
}

function drawPowerMeter(ctx, state) {
  const x = 470;
  const y = 606;
  const w = 340;
  panel(ctx, x - 16, y - 34, w + 32, 66, 16);
  text(ctx, 'CAST POWER', 640, y - 16, 17, '#b9c9d6', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 18, 9);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd47f');
  grad.addColorStop(0.65, '#ffd34d');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(18, w * state.power), 18, 9);
  ctx.fill();
  text(ctx, state.power > 0.82 ? 'DEEP WATER!' : state.power > 0.5 ? 'far…' : 'near shore',
    640, y + 36, 17, '#ffe9b8', 'center');
}

function drawTensionMeter(ctx, state) {
  const fish = state.fish;
  const limit = state.stats.tensionLimit;
  const frac = Math.min(1, fish.tension / limit);
  const x = 340;
  const y = 606;
  const w = 600;
  panel(ctx, x - 22, y - 52, w + 44, 100, 18);
  const rarity = rarityOf(fish.species);
  text(ctx, `${fish.species.name} · ${fish.kg.toFixed(1)} kg`, x, y - 30, 25, '#ffffff');
  text(ctx, rarity.label, x + w, y - 30, 20, rarity.color, 'right');

  // Tension bar with green / amber / red zones.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y - 12, w, 24, 12);
  ctx.fill();
  const zones = [[0, 0.3, '#5aa7c7'], [0.3, 0.72, '#63c74d'], [0.72, 0.9, '#f2b63c'], [0.9, 1, '#e5484d']];
  for (const [a, b, colour] of zones) {
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + w * a, y - 12, w * (b - a), 24);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = frac > 0.9 ? '#ff5a4d' : frac > 0.72 ? '#ffc94d' : '#a8e063';
  ctx.beginPath();
  ctx.roundRect(x, y - 12, Math.max(24, w * frac), 24, 12);
  ctx.fill();
  text(ctx, 'LINE TENSION', x + 6, y + 1, 16, 'rgba(10,26,38,0.85)');
  if (fish.surge > 0) text(ctx, 'SURGE — EASE OFF!', x + w - 6, y + 1, 19, '#7a1408', 'right');
  else if (fish.surgeWarn > 0) text(ctx, 'it is about to run…', x + w - 6, y + 1, 17, '#5c3a08', 'right', 'normal');

  // Distance-to-pier bar underneath.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y + 22, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#6fc3ff';
  ctx.beginPath();
  ctx.roundRect(x, y + 22, Math.max(12, w * (1 - fish.distance)), 12, 6);
  ctx.fill();
  text(ctx, 'REELING IT IN', x + 6, y + 28, 13, 'rgba(10,26,38,0.85)');
}

function drawMessage(ctx, state) {
  const m = state.message;
  const alpha = Math.min(1, m.t / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, m.title, 640, 118, 44, m.color, 'center', 'bold', TITLE_FONT);
  if (m.sub) text(ctx, m.sub, 640, 152, 21, 'rgba(255,255,255,0.92)', 'center', 'normal');
  ctx.restore();
}

export function drawCatchCard(ctx, state) {
  const record = state.lastCatch;
  if (!record) return;
  const { species, kg, value } = record;
  const rarity = rarityOf(species);
  const x = 390;
  const y = 150;
  const w = 500;
  const h = 300;
  panel(ctx, x, y, w, h, 24, 'rgba(14,28,44,0.9)');
  text(ctx, 'CAUGHT!', 640, y + 40, 30, '#ffe9a8', 'center', 'bold', TITLE_FONT);
  drawFish(ctx, species, 640, y + 128, 250 * species.size, { wiggle: state.time * 7 });
  text(ctx, species.name, 640, y + 196, 36, '#ffffff', 'center', 'bold', TITLE_FONT);
  text(ctx, `${rarity.label} · ${kg.toFixed(2)} kg`, 640, y + 230, 22, rarity.color, 'center');
  coinIcon(ctx, 574, y + 266, 12);
  text(ctx, `+${value} coins`, 594, y + 267, 27, '#ffe9a8');
  text(ctx, `Catch #${state.caught.length} of the day`, x + w - 24, y + 266, 19, '#b9c9d6', 'right', 'normal');
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,36,0.34)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 290;
  const y = 92;
  const w = 700;
  const h = 470;
  panel(ctx, x, y, w, h, 28, 'rgba(13,27,43,0.88)');
  text(ctx, 'LAST LIGHT LAGOON', 640, y + 62, 54, '#ffe9a8', 'center', 'bold', TITLE_FONT);
  text(ctx, 'One golden evening. One rod. How much is the day worth?', 640, y + 104, 22, '#cfe8ff', 'center', 'normal');
  drawFish(ctx, SPECIES[7], 640, y + 178, 270, { wiggle: state.time * 6 });
  const lines = [
    'Aim with the mouse or ← →, HOLD to charge, release to cast.',
    'Far casts and dusk bring rarer, richer fish.',
    'Strike when the bobber plunges — then fight the tension:',
    'hold to reel, ease off when the fish surges, or the line snaps.',
    'Spend coins in the tackle shop [B]; check the catch log [L].',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, y + 258 + i * 31, 21, '#e8f2f8', 'center', 'normal'));
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE to start fishing', 640, y + 432, 27, '#ffd34d', 'center');
  ctx.restore();
}

const SHOP_CARDS = [];
export function shopCardRects() {
  return SHOP_CARDS;
}

export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 130;
  const y = 92;
  const w = 1020;
  const h = 524;
  panel(ctx, x, y, w, h, 26, 'rgba(13,27,43,0.94)');
  text(ctx, 'TACKLE SHOP', x + 36, y + 48, 40, '#ffe9a8', 'left', 'bold', TITLE_FONT);
  text(ctx, 'The day pauses while you browse', x + 38, y + 84, 19, '#b9c9d6', 'left', 'normal');
  coinIcon(ctx, x + w - 170, y + 48, 14);
  text(ctx, `${state.coins} coins`, x + w - 148, y + 49, 30, '#ffe9a8');

  SHOP_CARDS.length = 0;
  UPGRADES.forEach((upgrade, i) => {
    const cx = x + 36 + (i % 2) * 484;
    const cy = y + 118 + Math.floor(i / 2) * 168;
    const cw = 452;
    const ch = 148;
    SHOP_CARDS.push({ x: cx, y: cy, w: cw, h: ch, index: i });
    const level = state.levels[upgrade.id];
    const maxed = level >= 3;
    const price = maxed ? null : upgrade.prices[level];
    const afford = !maxed && state.coins >= price;
    panel(ctx, cx, cy, cw, ch, 18, afford ? 'rgba(28,52,72,0.95)' : 'rgba(22,36,52,0.9)');
    drawUpgradeIcon(ctx, upgrade.icon, cx + 52, cy + 56);
    text(ctx, upgrade.name, cx + 102, cy + 38, 28, '#ffffff');
    // Level pips.
    for (let p = 0; p < 3; p += 1) {
      ctx.fillStyle = p < level ? '#ffd34d' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(cx + 112 + p * 26, cy + 70, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, maxed ? 'Fully upgraded' : upgrade.blurb[level], cx + 102, cy + 94, 20, '#cfe8ff', 'left', 'normal');
    if (!maxed) {
      coinIcon(ctx, cx + cw - 118, cy + ch - 30, 11);
      text(ctx, `${price}`, cx + cw - 100, cy + ch - 29, 26, afford ? '#ffe9a8' : '#ff9d8a');
      text(ctx, `press ${i + 1}`, cx + 24, cy + ch - 29, 17, '#8fa6b8', 'left', 'normal');
    } else {
      text(ctx, 'MAX', cx + cw - 24, cy + ch - 29, 24, '#8fe388', 'right');
    }
  });
  const best = state.best;
  text(ctx, `Day so far: ${state.caught.length} fish caught · worth ${state.totalWorth}¢`
    + (best ? ` · best ${best.species.name} ${best.value}¢` : ''),
  640, y + h - 62, 21, '#cfe8ff', 'center');
  text(ctx, 'B or ESC to return to the pier', 640, y + h - 30, 20, '#b9c9d6', 'center', 'normal');
}

function drawUpgradeIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (icon === 'rod') {
    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, 30);
    ctx.quadraticCurveTo(6, -6, 30, -34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(30, -34);
    ctx.quadraticCurveTo(34, -6, 28, 16);
    ctx.stroke();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(28, 20, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'line') {
    ctx.strokeStyle = '#6fc3ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      ctx.ellipse(0, -16 + i * 16, 26, 9, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  } else if (icon === 'bait') {
    ctx.fillStyle = '#f2b63c';
    ctx.beginPath();
    ctx.ellipse(0, 8, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d47f16';
    ctx.fillRect(-12, -26, 24, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-7, -2, 6, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    glow.addColorStop(0, 'rgba(255,206,110,0.8)');
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(-10, -29, 20, 6);
    ctx.fillRect(-10, 23, 20, 6);
  }
  ctx.restore();
}

export function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,28,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 260;
  const y = 84;
  const w = 760;
  const h = 540;
  panel(ctx, x, y, w, h, 26, 'rgba(13,27,43,0.94)');
  text(ctx, 'CATCH LOG', x + 36, y + 48, 40, '#ffe9a8', 'left', 'bold', TITLE_FONT);
  text(ctx, `${state.caught.length} fish · worth ${state.totalWorth}¢ so far`, x + w - 36, y + 48, 23, '#cfe8ff', 'right');

  const rows = state.caught.slice(-9).reverse();
  if (rows.length === 0) {
    text(ctx, 'Nothing yet — the lagoon is waiting.', 640, y + 180, 24, '#b9c9d6', 'center', 'normal');
  }
  rows.forEach((record, i) => {
    const ry = y + 112 + i * 44;
    const rarity = rarityOf(record.species);
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(x + 24, ry - 20, w - 48, 40, 10);
      ctx.fill();
    }
    drawFish(ctx, record.species, x + 82, ry, 74, { wiggle: state.time * 5 + i });
    text(ctx, record.species.name, x + 140, ry, 24, '#ffffff');
    text(ctx, rarity.label, x + 386, ry, 16, rarity.color);
    text(ctx, `${record.kg.toFixed(2)} kg`, x + 578, ry, 21, '#cfe8ff', 'right', 'normal');
    coinIcon(ctx, x + 612, ry, 10);
    text(ctx, `${record.value}`, x + w - 36, ry, 24, '#ffe9a8', 'right');
  });

  const footY = y + h - 44;
  ctx.strokeStyle = 'rgba(255,220,160,0.3)';
  ctx.beginPath();
  ctx.moveTo(x + 36, footY - 28);
  ctx.lineTo(x + w - 36, footY - 28);
  ctx.stroke();
  const best = state.best;
  text(ctx, best ? `Best catch: ${best.species.name} · ${best.value}¢` : 'Best catch: —',
    x + 36, footY, 22, '#e8f2f8');
  text(ctx, `Best streak ×${state.bestStreak}`, x + w - 36, footY, 22, '#ffb35c', 'right');
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,24,0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = 310;
  const y = 86;
  const w = 660;
  const h = 520;
  panel(ctx, x, y, w, h, 28, 'rgba(13,24,42,0.94)');
  text(ctx, 'THE DAY IS DONE', 640, y + 54, 44, '#ffe9a8', 'center', 'bold', TITLE_FONT);
  text(ctx, 'What the lagoon gave up before dark:', 640, y + 96, 21, '#cfe8ff', 'center', 'normal');

  const best = state.best;
  const lines = [
    ['Fish caught', `${state.caught.length}`],
    ['Total worth', `${state.totalWorth} coins`],
    ['Best catch', best ? `${best.species.name} · ${best.kg.toFixed(2)} kg · ${best.value}¢` : '—'],
    ['Best streak', `×${state.bestStreak}`],
    ['Casts made', `${state.casts}`],
    ['Perfect strikes', `${state.perfectStrikes}`],
    ['Lines snapped', `${state.snaps}`],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 142 + i * 40;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(x + 40, ly - 20, w - 80, 40, 10);
      ctx.fill();
    }
    text(ctx, label, x + 64, ly, 24, '#b9c9d6', 'left', 'normal');
    text(ctx, value, x + w - 64, ly, 26, '#ffffff', 'right');
  });

  const grade = state.totalWorth >= 2600 ? 'Legend of the Lagoon'
    : state.totalWorth >= 1800 ? 'Master Angler'
    : state.totalWorth >= 1100 ? 'Seasoned Fisher'
    : state.totalWorth >= 550 ? 'Promising Cast'
    : 'The fish thank you for visiting';
  text(ctx, grade, 640, y + 442, 32, '#ffd34d', 'center', 'bold', TITLE_FONT);
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press SPACE for a new day', 640, y + 486, 24, '#e8f2f8', 'center');
  ctx.restore();
}
