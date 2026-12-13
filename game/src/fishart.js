// Drawing fish: one painter for every species, shaped by its pattern.
// A fish is drawn facing right, centred on (x, y), `length` pixels nose to
// tail tip; `dir` flips it, `wiggle` bends the tail for swimming, and
// `silhouette` paints it as a dark underwater shadow instead of in colour.

function bodyPath(ctx, L, H) {
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.28, -H * 0.52, -L * 0.18, -H * 0.5, -L * 0.36, -H * 0.16);
  ctx.lineTo(-L * 0.36, H * 0.16);
  ctx.bezierCurveTo(-L * 0.18, H * 0.5, L * 0.28, H * 0.52, L * 0.5, 0);
  ctx.closePath();
}

function tailPath(ctx, L, H, bend) {
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.quadraticCurveTo(-L * 0.52, -H * 0.55 + bend, -L * 0.58, -H * 0.62 + bend);
  ctx.quadraticCurveTo(-L * 0.46, bend * 0.6, -L * 0.58, H * 0.62 + bend);
  ctx.quadraticCurveTo(-L * 0.52, H * 0.55 + bend, -L * 0.34, 0);
  ctx.closePath();
}

export function drawFish(ctx, species, x, y, length, options = {}) {
  const dir = options.dir ?? 1;
  const wiggle = options.wiggle ?? 0;
  const silhouette = options.silhouette ?? false;
  const tilt = options.tilt ?? 0;
  const L = length;
  const H = length * (species.pattern === 'eel' ? 0.2 : 0.42);
  const bend = Math.sin(wiggle) * H * 0.35;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);

  const body = silhouette ? 'rgba(10,38,52,0.55)' : species.body;
  const belly = silhouette ? 'rgba(10,38,52,0.55)' : species.belly;
  const fin = silhouette ? 'rgba(10,38,52,0.55)' : species.fin;

  // Glow halo for the rare night fish.
  if (!silhouette && species.pattern === 'glow') {
    const halo = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.75);
    halo.addColorStop(0, 'rgba(255,214,110,0.5)');
    halo.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail and dorsal fin behind the body.
  ctx.fillStyle = fin;
  tailPath(ctx, L, H, bend);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.12, -H * 0.42);
  ctx.quadraticCurveTo(-L * 0.08, -H * 0.85, -L * 0.28, -H * 0.34);
  ctx.quadraticCurveTo(-L * 0.05, -H * 0.3, L * 0.12, -H * 0.42);
  ctx.fill();

  // Body: species colour on top, pale belly below, clipped to the outline.
  bodyPath(ctx, L, H);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, L, H);
  ctx.clip();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(L * 0.02, H * 0.42, L * 0.46, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!silhouette) paintPattern(ctx, species, L, H);

  // Sheen along the back.
  const sheen = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L * 0.6, -H * 0.55, L * 1.2, H * 0.75);
  ctx.restore();

  // Pectoral fin, gill curve, eye and mouth.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(L * 0.08, H * 0.14);
  ctx.rotate(0.7 + Math.sin(wiggle * 1.7) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, H * 0.16, L * 0.07, H * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!silhouette) {
    ctx.strokeStyle = 'rgba(40,30,20,0.35)';
    ctx.lineWidth = Math.max(1.5, L * 0.012);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.36, -H * 0.14, Math.max(2.5, L * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.arc(L * 0.375, -H * 0.14, Math.max(1.4, L * 0.026), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,20,0.55)';
    ctx.beginPath();
    ctx.arc(L * 0.47, H * 0.06, L * 0.05, 0.4, 2.2);
    ctx.stroke();
  }

  // The lanternfish carries its namesake: a glowing lure on a stalk.
  if (!silhouette && species.id === 'lantern') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(2, L * 0.016);
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -H * 0.36);
    ctx.quadraticCurveTo(L * 0.5, -H * 0.95, L * 0.68, -H * 0.8);
    ctx.stroke();
    const lamp = ctx.createRadialGradient(L * 0.68, -H * 0.8, 1, L * 0.68, -H * 0.8, L * 0.16);
    lamp.addColorStop(0, 'rgba(255,246,200,1)');
    lamp.addColorStop(0.35, 'rgba(255,205,80,0.9)');
    lamp.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(L * 0.68, -H * 0.8, L * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function paintPattern(ctx, species, L, H) {
  ctx.save();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(120,52,10,0.45)';
    for (let i = 0; i < 4; i += 1) {
      const x = L * (0.22 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.035, H * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(90,26,14,0.5)';
    const spots = [[0.24, -0.2], [0.05, -0.3], [-0.14, -0.18], [0.14, 0.02], [-0.05, 0.08], [-0.24, -0.02], [0.3, 0.08]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(L * sx, H * sy, L * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,220,170,0.4)';
    ctx.lineWidth = Math.max(1.2, L * 0.01);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - col * 0.13) + (row % 2) * L * 0.06, H * (-0.24 + row * 0.24), L * 0.07, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = 'rgba(224,96,40,0.85)';
    const patches = [[0.26, -0.22, 0.11], [-0.02, -0.3, 0.13], [-0.26, -0.1, 0.09], [0.1, 0.14, 0.07]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(L * px, H * py, L * pr, H * pr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(L * (0.3 - i * 0.12), H * 0.05, Math.max(1.6, L * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'eel') {
    ctx.strokeStyle = 'rgba(220,240,245,0.5)';
    ctx.lineWidth = Math.max(1.5, L * 0.014);
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -H * 0.1);
    ctx.quadraticCurveTo(0, H * 0.16, -L * 0.36, -H * 0.05);
    ctx.stroke();
  }
  ctx.restore();
}
