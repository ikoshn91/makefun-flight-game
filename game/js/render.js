// Canvas renderer: sunset sky, archipelago, courier plane, instruments.
// Everything is drawn in code; there are no image assets to load.
import { VIEW, PALETTE } from './config.js';
import { nextObjective } from './world.js';
import { routeGoals } from './missions.js';

const W = VIEW.width, H = VIEW.height, HORIZON = VIEW.horizon;

function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function projectWorld(state, wx, wy, wz) {
  const dz = wz - state.plane.z;
  if (dz < 6) return null;
  const f = 21000 / (dz + 55);
  return {
    x: 640 + (wx - state.plane.x) * f,
    y: 438 - (wy - state.plane.y) * f * 0.82,
    f, dz,
  };
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(24,8,44,0.55)';
  ctx.fillText(str, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function roundedPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); }
}

export function drawSunsetSky(ctx, state) {
  const dusk = state.world.route.dusk;
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  sky.addColorStop(0, dusk > 0.5 ? '#170b38' : PALETTE.skyTop);
  sky.addColorStop(0.42, dusk > 0.5 ? '#4b1d63' : PALETTE.skyMid);
  sky.addColorStop(0.74, '#c94b63');
  sky.addColorStop(1, PALETTE.skyGlow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON + 40);

  // Early stars fade in as the route gets later in the evening.
  if (dusk > 0.15) {
    for (let i = 0; i < 90; i++) {
      const sx = hash(i * 3 + 1) * W, sy = hash(i * 7 + 2) * 300;
      ctx.globalAlpha = dusk * (0.35 + hash(i) * 0.65);
      ctx.fillStyle = '#fff6d8';
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  // The huge setting sun, right of centre so the plane owns the left.
  const sunX = 888 - state.plane.x * 26, sunY = HORIZON - 84, sunR = 118;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 340);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.45, 'rgba(255,140,66,0.38)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 360, sunY - 360, 720, 720);
  const disc = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  disc.addColorStop(0, PALETTE.sunCore); disc.addColorStop(0.65, '#ffd166'); disc.addColorStop(1, PALETTE.sunEdge);
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fillStyle = disc; ctx.fill();
  // Thin cloud bands slice the disc, poster-style.
  ctx.fillStyle = 'rgba(123,45,139,0.5)';
  ctx.fillRect(sunX - sunR, sunY + 26, sunR * 2, 9);
  ctx.fillRect(sunX - sunR, sunY + 58, sunR * 2, 13);

  drawParallaxClouds(ctx, state);
  drawDistantIslands(ctx, state);
}

function cloudPuff(ctx, x, y, s, body, lit) {
  ctx.fillStyle = body;
  for (const [dx, dy, r] of [[-70, 8, 42], [-28, -14, 56], [26, -20, 64], [76, 4, 44], [0, 14, 58]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.78 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit;
  ctx.beginPath(); ctx.ellipse(x, y + 30 * s, 96 * s, 11 * s, 0, 0, Math.PI); ctx.fill();
}

function drawParallaxClouds(ctx, state) {
  const t = state.renderT || 0;
  const layers = [
    { y: 96, s: 0.85, speed: 2.2, body: 'rgba(88,40,122,0.72)', lit: 'rgba(255,150,90,0.5)' },
    { y: 196, s: 1.25, speed: 4.5, body: 'rgba(110,46,128,0.68)', lit: 'rgba(255,166,88,0.62)' },
    { y: 322, s: 1.7, speed: 8, body: 'rgba(140,58,118,0.58)', lit: 'rgba(255,184,92,0.72)' },
  ];
  layers.forEach((layer, li) => {
    for (let i = 0; i < 5; i++) {
      const span = 1720;
      let x = (hash(li * 40 + i * 9) * span - t * layer.speed - state.plane.z * (0.12 + li * 0.1)) % span;
      if (x < -260) x += span;
      cloudPuff(ctx, x - 180, layer.y + hash(i + li) * 44, layer.s, layer.body, layer.lit);
    }
  });
}

function drawDistantIslands(ctx, state) {
  ctx.fillStyle = 'rgba(62,26,84,0.85)';
  for (const [x, w, h] of [[60, 300, 54], [330, 210, 36], [1160, 280, 62]]) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, HORIZON + 6);
    ctx.quadraticCurveTo(x - w * 0.18, HORIZON - h, x + w * 0.08, HORIZON - h * 0.72);
    ctx.quadraticCurveTo(x + w * 0.3, HORIZON - h * 0.4, x + w / 2, HORIZON + 6);
    ctx.closePath(); ctx.fill();
  }
  drawHeroLighthouseIsland(ctx, state);
}

// A guaranteed poster element: lit lighthouse on the right horizon.
function drawHeroLighthouseIsland(ctx, state) {
  const t = state.renderT || 0;
  const x = 1102 - state.plane.x * 18, base = HORIZON + 26;
  ctx.fillStyle = '#123f36';
  ctx.beginPath(); ctx.ellipse(x, base, 172, 40, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d5c3a';
  ctx.beginPath(); ctx.ellipse(x - 18, base - 16, 128, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(x, base + 4, 176, 17, 0, 0, Math.PI); ctx.fill();
  for (let i = 0; i < 5; i++) drawPalm(ctx, x - 118 + i * 52, base - 22 - hash(i * 5) * 14, 0.85 + hash(i) * 0.4, i);
  // Lighthouse tower with red bands and a rotating beam.
  const lx = x + 66, top = base - 168;
  ctx.fillStyle = '#f7ead2';
  ctx.beginPath(); ctx.moveTo(lx - 17, base - 18); ctx.lineTo(lx - 11, top + 26); ctx.lineTo(lx + 11, top + 26); ctx.lineTo(lx + 17, base - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.fillRect(lx - 14.5, top + 58, 29, 20); ctx.fillRect(lx - 16, top + 104, 32, 20);
  ctx.fillStyle = '#2b1458'; ctx.fillRect(lx - 15, top + 14, 30, 14);
  const beamAngle = Math.sin(t * 0.55) * 0.5 - 0.12;
  const beam = ctx.createLinearGradient(lx, top, lx - 330, top - 40);
  beam.addColorStop(0, 'rgba(255,240,166,0.75)'); beam.addColorStop(1, 'rgba(255,240,166,0)');
  ctx.save(); ctx.translate(lx, top + 6); ctx.rotate(beamAngle);
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-340, -42); ctx.lineTo(-340, 34); ctx.closePath(); ctx.fill();
  ctx.restore();
  const lamp = ctx.createRadialGradient(lx, top + 6, 1, lx, top + 6, 34);
  lamp.addColorStop(0, 'rgba(255,246,190,1)'); lamp.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(lx, top + 6, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8cf'; ctx.beginPath(); ctx.arc(lx, top + 6, 8, 0, Math.PI * 2); ctx.fill();
}

export function drawSparklingSea(ctx, state) {
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, '#e8763f'); sea.addColorStop(0.16, '#7a5a72');
  sea.addColorStop(0.42, PALETTE.seaMid); sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  const t = state.renderT || 0;
  // Sun glitter path under the disc.
  for (let i = 0; i < 130; i++) {
    const row = hash(i * 11 + 4);
    const y = HORIZON + 8 + row * 150;
    const spread = 26 + row * 190;
    const x = 888 - state.plane.x * 26 + (hash(i * 17) - 0.5) * spread * 2 +
      Math.sin(t * 2.4 + i) * 7;
    const len = 12 + hash(i * 23) * 44 * (0.4 + row);
    ctx.globalAlpha = 0.28 + hash(i * 29) * 0.6;
    ctx.strokeStyle = i % 4 ? PALETTE.seaSpark : '#fff3c4';
    ctx.lineWidth = 2 + row * 2.6;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // General wave sparkle scrolling toward the viewer.
  ctx.strokeStyle = 'rgba(190,245,240,0.5)';
  for (let i = 0; i < 70; i++) {
    const cycle = ((hash(i * 31) + state.plane.z * 0.0016 + t * 0.012) % 1);
    const y = HORIZON + 14 + cycle * 150;
    const x = hash(i * 37) * W;
    const len = 10 + cycle * 52;
    ctx.globalAlpha = 0.12 + cycle * 0.4; ctx.lineWidth = 1.6 + cycle * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPalm(ctx, x, y, s, seed) {
  const lean = (hash(seed * 13 + 2) - 0.5) * 22;
  ctx.strokeStyle = '#5d3b22'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.4, y - 30 * s, x + lean, y - 56 * s); ctx.stroke();
  ctx.strokeStyle = PALETTE.palm; ctx.lineWidth = 4.4 * s;
  for (let i = 0; i < 6; i++) {
    const a = -0.25 - i * 0.52;
    ctx.beginPath(); ctx.moveTo(x + lean, y - 56 * s);
    ctx.quadraticCurveTo(
      x + lean + Math.cos(a) * 30 * s, y - 56 * s + Math.sin(a) * 24 * s - 12 * s,
      x + lean + Math.cos(a) * 46 * s, y - 56 * s + Math.sin(a) * 30 * s + 12 * s);
    ctx.stroke();
  }
}

function drawIsland(ctx, state, island) {
  const p = projectWorld(state, island.x, 0, island.z);
  if (!p || p.x < -420 || p.x > W + 420) return;
  const w = island.size * p.f * 0.64;
  const h = w * 0.2;
  const y = p.y + p.f * 0.16;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath(); ctx.ellipse(p.x, y, w, h * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  const green = ctx.createLinearGradient(0, y - h * 1.7, 0, y);
  green.addColorStop(0, '#3fae62'); green.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = green;
  ctx.beginPath(); ctx.ellipse(p.x, y - h * 0.42, w * 0.82, h * 1.12, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,110,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x + w * 0.24, y - h * 0.72, w * 0.42, h * 0.5, -0.2, Math.PI, Math.PI * 2); ctx.fill();
  const palmScale = clamp(w / 190, 0.24, 1.25);
  for (let i = 0; i < island.palms; i++) {
    const px = p.x + (hash(island.seed + i * 7) - 0.5) * w * 1.25;
    drawPalm(ctx, px, y - h * (0.5 + hash(i + island.seed) * 0.5), palmScale, island.seed + i);
  }
  for (let i = 0; i < island.huts; i++) {
    const hx = p.x + (hash(island.seed + 50 + i * 9) - 0.5) * w * 0.95;
    const hy = y - h * 0.55, hs = clamp(w / 210, 0.25, 1.1);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(hx - 17 * hs, hy - 18 * hs, 34 * hs, 20 * hs);
    ctx.fillStyle = '#c94b3d';
    ctx.beginPath(); ctx.moveTo(hx - 23 * hs, hy - 17 * hs); ctx.lineTo(hx, hy - 38 * hs); ctx.lineTo(hx + 23 * hs, hy - 17 * hs); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(hx - 4 * hs, hy - 13 * hs, 8 * hs, 10 * hs);
  }
  if (island.lighthouse && w > 70) {
    const lx = p.x + w * 0.48, lh = clamp(w * 0.62, 42, 150);
    ctx.fillStyle = '#f7ead2';
    ctx.beginPath(); ctx.moveTo(lx - lh * 0.11, y - h * 0.4); ctx.lineTo(lx - lh * 0.07, y - h * 0.4 - lh);
    ctx.lineTo(lx + lh * 0.07, y - h * 0.4 - lh); ctx.lineTo(lx + lh * 0.11, y - h * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.planeRed; ctx.fillRect(lx - lh * 0.09, y - h * 0.4 - lh * 0.68, lh * 0.18, lh * 0.16);
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(lx, y - h * 0.4 - lh - 5, lh * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGoldRing(ctx, x, y, radius, state, isNext) {
  const t = state.renderT || 0;
  const pulse = 1 + Math.sin(t * 3.2) * 0.018;
  const r = radius * pulse;
  ctx.save();
  ctx.shadowColor = 'rgba(255,190,40,0.95)';
  ctx.shadowBlur = isNext ? 42 : 24;
  ctx.strokeStyle = '#e8930c'; ctx.lineWidth = Math.max(7, r * 0.17);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = Math.max(5, r * 0.125);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.goldHot; ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.beginPath(); ctx.arc(x, y, r * 0.965, 0, Math.PI * 2); ctx.stroke();
  // Lit studs around the ring read as a built gate, not a drawn circle.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.35;
    ctx.fillStyle = i % 2 ? '#fff6c8' : '#ffb703';
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(2.6, r * 0.05), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawDropZone(ctx, state, objective) {
  const p = projectWorld(state, objective.x, 0, objective.z);
  if (!p) return;
  const w = p.f * 0.95, y = p.y + p.f * 0.1;
  // Beacon column so the target reads from far away.
  const beam = ctx.createLinearGradient(0, y - 300, 0, y);
  beam.addColorStop(0, 'rgba(120,255,190,0)'); beam.addColorStop(1, 'rgba(120,255,190,0.4)');
  if (p.dz < 520) { ctx.fillStyle = beam; ctx.fillRect(p.x - w * 0.09, y - 300, w * 0.18, 300); }
  for (const [scale, color] of [[1, '#ff5d47'], [0.66, '#fff6e0'], [0.34, '#ff5d47']]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(p.x, y, w * scale, w * 0.2 * scale, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (w > 78) text(ctx, 'DROP', p.x, y - w * 0.34, clamp(w * 0.24, 15, 34), '#d8ffe9', 'center');
}

function drawRunway(ctx, state, objective) {
  const p = projectWorld(state, objective.x, 0, objective.z);
  if (!p) return;
  const w = p.f * 1.15, y = p.y + p.f * 0.14;
  ctx.fillStyle = '#33304a';
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.16, y - w * 0.34); ctx.lineTo(p.x + w * 0.16, y - w * 0.34);
  ctx.lineTo(p.x + w * 0.62, y + w * 0.2); ctx.lineTo(p.x - w * 0.62, y + w * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = Math.max(2, w * 0.02); ctx.setLineDash([w * 0.07, w * 0.05]);
  ctx.beginPath(); ctx.moveTo(p.x, y - w * 0.32); ctx.lineTo(p.x, y + w * 0.18); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    const f = i / 5, ly = y - w * 0.32 + f * w * 0.5, lx = w * (0.18 + f * 0.42);
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(p.x - lx, ly, 3 + f * 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + lx, ly, 3 + f * 4, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'LANTERN STRIP', p.x, y - w * 0.48, clamp(w * 0.17, 14, 30), '#ffe9a8', 'center');
}

export function drawCourierPlane(ctx, state, cx, cy, scale) {
  const p = state.plane;
  const t = state.renderT || 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.bank * 0.42 - p.pitch * 0.35);
  ctx.scale(scale, scale);

  // Wind trails streaming off the wingtips.
  ctx.strokeStyle = 'rgba(255,246,224,0.55)'; ctx.lineCap = 'round';
  for (const [y0, len, lw] of [[-96, 210, 4], [104, 250, 5], [-18, 180, 3]]) {
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-60, y0);
    ctx.quadraticCurveTo(-60 - len * 0.55, y0 + Math.sin(t * 6 + y0) * 7, -60 - len, y0 + 14);
    ctx.stroke();
  }
  // Exhaust puffs behind the cowling.
  for (let i = 0; i < 5; i++) {
    const f = ((t * 1.6 + i / 5) % 1);
    ctx.globalAlpha = 0.32 * (1 - f);
    ctx.fillStyle = '#f4e8ff';
    ctx.beginPath(); ctx.arc(96 - f * 190, 34 + f * 26, 7 + f * 17, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Far wing, swept up behind the fuselage.
  const farWing = ctx.createLinearGradient(0, -120, 0, 0);
  farWing.addColorStop(0, '#e86a4e'); farWing.addColorStop(1, '#a52f24');
  ctx.fillStyle = farWing;
  ctx.beginPath();
  ctx.moveTo(58, -26); ctx.lineTo(150, -118); ctx.quadraticCurveTo(168, -126, 162, -104);
  ctx.lineTo(104, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath(); ctx.moveTo(132, -100); ctx.lineTo(150, -118); ctx.quadraticCurveTo(168, -126, 162, -104); ctx.lineTo(146, -82); ctx.closePath(); ctx.fill();

  // Tail fin with the courier stripe and a roundel.
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(-196, -34); ctx.quadraticCurveTo(-216, -116, -182, -128);
  ctx.quadraticCurveTo(-148, -122, -140, -52); ctx.lineTo(-156, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(-204, -78); ctx.lineTo(-146, -66); ctx.lineTo(-144, -50); ctx.lineTo(-198, -60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(-176, -96, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.teal; ctx.beginPath(); ctx.arc(-176, -96, 9, 0, Math.PI * 2); ctx.fill();
  // Horizontal stabiliser.
  ctx.fillStyle = '#b23427';
  ctx.beginPath(); ctx.moveTo(-206, -22); ctx.lineTo(-132, -34); ctx.lineTo(-118, -8); ctx.lineTo(-188, 4); ctx.closePath(); ctx.fill();

  // Fuselage: shaded, tapered, warm rim light along the top.
  const body = ctx.createLinearGradient(0, -64, 0, 58);
  body.addColorStop(0, '#ffe9bd'); body.addColorStop(0.38, PALETTE.planeCream);
  body.addColorStop(0.72, '#e8a05c'); body.addColorStop(1, '#9c4a2d');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-214, -26);
  ctx.quadraticCurveTo(-120, -58, 24, -52);
  ctx.quadraticCurveTo(150, -46, 206, -22);
  ctx.quadraticCurveTo(232, -6, 224, 16);
  ctx.quadraticCurveTo(196, 44, 92, 50);
  ctx.quadraticCurveTo(-70, 56, -168, 24);
  ctx.quadraticCurveTo(-214, 8, -214, -26);
  ctx.closePath(); ctx.fill();
  // Courier cheatline and portholes.
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(-196, 2); ctx.quadraticCurveTo(0, -14, 214, 2);
  ctx.lineTo(212, 18); ctx.quadraticCurveTo(0, 4, -188, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#173a5e';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.ellipse(-96 + i * 34, -26, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,240,255,0.85)';
    ctx.beginPath(); ctx.ellipse(-99 + i * 34, -29, 4, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#173a5e';
  }
  text(ctx, 'POST', -148, 20, 24, '#7c2d1e', 'center', 900);
  // Warm rim light.
  ctx.strokeStyle = 'rgba(255,190,90,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-200, -34); ctx.quadraticCurveTo(-60, -60, 120, -48); ctx.stroke();

  // Cockpit canopy with a glass glint.
  const glass = ctx.createLinearGradient(70, -84, 150, -30);
  glass.addColorStop(0, '#bdefff'); glass.addColorStop(0.5, '#2e7fb8'); glass.addColorStop(1, '#173a5e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(66, -42); ctx.quadraticCurveTo(86, -88, 128, -86);
  ctx.quadraticCurveTo(164, -82, 172, -40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(88, -78); ctx.quadraticCurveTo(112, -86, 132, -80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(118, -86); ctx.lineTo(118, -42); ctx.stroke();

  // Engine cowling and spinning propeller blur disc.
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath(); ctx.ellipse(204, -2, 34, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c2d1e'; ctx.beginPath(); ctx.ellipse(222, -2, 15, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(238, -2);
  const blur = ctx.createRadialGradient(0, 0, 8, 0, 0, 112);
  blur.addColorStop(0, 'rgba(255,240,210,0.06)'); blur.addColorStop(0.78, 'rgba(255,226,180,0.20)');
  blur.addColorStop(0.96, 'rgba(255,240,210,0.5)'); blur.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = blur;
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 112, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(p.prop) * 0.16);
  ctx.fillStyle = 'rgba(62,32,24,0.88)';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-5, 0); ctx.quadraticCurveTo(7, dir * 58, 2, dir * 106);
    ctx.quadraticCurveTo(-8, dir * 58, -7, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.ellipse(-2, dir * 98, 6, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(62,32,24,0.88)';
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(240, -2, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(236, -6, 4.5, 0, Math.PI * 2); ctx.fill();

  // Near wing: the big readable shape sweeping toward the viewer.
  const nearWing = ctx.createLinearGradient(-40, 10, -140, 150);
  nearWing.addColorStop(0, '#f0784f'); nearWing.addColorStop(0.55, PALETTE.planeRed); nearWing.addColorStop(1, '#8e2a20');
  ctx.fillStyle = nearWing;
  ctx.beginPath();
  ctx.moveTo(96, 22); ctx.lineTo(-34, 138); ctx.quadraticCurveTo(-58, 156, -84, 140);
  ctx.lineTo(-118, 44); ctx.quadraticCurveTo(-40, 18, 96, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath(); ctx.moveTo(-34, 138); ctx.quadraticCurveTo(-58, 156, -84, 140); ctx.lineTo(-96, 104); ctx.lineTo(-52, 112); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,160,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(88, 26); ctx.lineTo(-40, 134); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,207,63,0.85)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(-58, 128); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,20,16,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(20, 34); ctx.lineTo(-84, 118); ctx.stroke();
  // Wing struts.
  ctx.strokeStyle = '#5d3b22'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, 44); ctx.lineTo(-52, 116); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(74, 40); ctx.lineTo(-18, 122); ctx.stroke();
  // Fixed landing gear with spats.
  ctx.strokeStyle = '#3c2a20'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(52, 48); ctx.lineTo(38, 92); ctx.stroke();
  ctx.fillStyle = '#2b2135'; ctx.beginPath(); ctx.ellipse(36, 100, 17, 21, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(36, 100, 7, 0, Math.PI * 2); ctx.fill();

  // The parcel slung under the fuselage on a string.
  if (state.hasParcel) {
    const sway = Math.sin(t * 2.6) * 7 - p.bank * 26;
    ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-88, 40); ctx.lineTo(-118 + sway, 84); ctx.stroke();
    ctx.save(); ctx.translate(-118 + sway, 106); ctx.rotate(sway * 0.012);
    ctx.fillStyle = '#c98d4e'; ctx.fillRect(-30, -22, 60, 46);
    ctx.fillStyle = '#a96f35'; ctx.fillRect(-30, 8, 60, 16);
    ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-30, -1); ctx.lineTo(30, -1); ctx.moveTo(0, -22); ctx.lineTo(0, 24); ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.fillRect(7, -17, 19, 13);
    ctx.fillStyle = PALETTE.planeRed; ctx.fillRect(9, -15, 6, 6);
    ctx.restore();
  }
  ctx.restore();
}

function drawFallingParcel(ctx, state) {
  if (!state.parcel) return;
  const p = projectWorld(state, state.parcel.x, state.parcel.y, state.parcel.z);
  if (!p) return;
  const s = clamp(p.f / 130, 0.35, 1.1);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s); ctx.rotate(state.renderT * 1.4);
  ctx.fillStyle = '#c98d4e'; ctx.fillRect(-24, -18, 48, 38);
  ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 20); ctx.stroke();
  ctx.restore();
  // Little parachute canopy above it.
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 44 * s, 42 * s, 17 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(p.x - 40 * s, p.y - 42 * s); ctx.lineTo(p.x, p.y - 14 * s);
  ctx.moveTo(p.x + 40 * s, p.y - 42 * s); ctx.lineTo(p.x, p.y - 14 * s); ctx.stroke();
}

function drawObjectiveArrow(ctx, state, planeX, planeY) {
  const objective = nextObjective(state.world, state.plane.z);
  if (!objective) return;
  const p = projectWorld(state, objective.x, objective.kind === 'ring' ? objective.y : 0.24, objective.z);
  if (!p) return;
  const tx = clamp(p.x, 90, W - 90), ty = clamp(p.y, 120, 620);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,233,138,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([12, 11]);
  ctx.beginPath(); ctx.moveTo(planeX + 235, planeY - 6);
  ctx.quadraticCurveTo((planeX + tx) / 2, Math.min(planeY, ty) - 70, tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  const angle = Math.atan2(ty - planeY, tx - planeX);
  ctx.translate(tx, ty); ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -15); ctx.lineTo(-6, 0); ctx.lineTo(-14, 15); ctx.closePath(); ctx.fill();
  ctx.restore();
  const metres = Math.max(0, Math.round(objective.z - state.plane.z));
  const label = objective.kind === 'ring' ? `RING ${metres}m`
    : objective.kind === 'drop' ? `DROP ${metres}m` : `LAND ${metres}m`;
  const labelY = clamp(ty + p.f * 0.62 + 16, 150, 628);
  roundedPanel(ctx, tx - 62, labelY, 124, 32, 9, 'rgba(36,17,63,0.82)', 'rgba(255,207,63,0.8)');
  text(ctx, label, tx, labelY + 17, 18, '#ffe98a', 'center');
}

function gauge(ctx, x, y, r, value, max, label, unit, needleColor) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1d1236'; ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,224,0.75)'; ctx.lineWidth = 2.4;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const frac = clamp(value / max, 0, 1);
  const na = Math.PI * 0.78 + frac * Math.PI * 1.44;
  ctx.strokeStyle = needleColor; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 13), y + Math.sin(na) * (r - 13)); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, label, x, y - r - 12, 15, '#ffdf9e', 'center');
  text(ctx, `${Math.round(value)}${unit}`, x, y + r * 0.52, 27, '#fff6e0', 'center', 900);
}

function barGauge(ctx, x, y, w, frac, label, color) {
  text(ctx, label, x, y - 13, 16, '#ffdf9e', 'left');
  roundedPanel(ctx, x, y, w, 19, 9, 'rgba(255,246,224,0.16)', 'rgba(255,246,224,0.4)');
  const warn = frac < 0.26;
  roundedPanel(ctx, x + 2, y + 2, Math.max(8, (w - 4) * clamp(frac, 0, 1)), 15, 7,
    warn ? PALETTE.danger : color, null);
  text(ctx, `${Math.round(frac * 100)}%`, x + w + 10, y + 10, 19, warn ? '#ffb3a6' : '#fff6e0', 'left', 900);
}

export function drawCockpitInstruments(ctx, state) {
  const p = state.plane;
  const panelY = 664;
  const panel = ctx.createLinearGradient(0, panelY, 0, H);
  panel.addColorStop(0, 'rgba(43,20,72,0.94)'); panel.addColorStop(1, 'rgba(22,10,42,0.97)');
  ctx.fillStyle = panel; ctx.fillRect(0, panelY, W, H - panelY);
  ctx.fillStyle = '#c9a24d'; ctx.fillRect(0, panelY, W, 4);
  // Rivets along the brass trim.
  ctx.fillStyle = '#ffe9a8';
  for (let x = 24; x < W; x += 56) { ctx.beginPath(); ctx.arc(x, panelY + 11, 3, 0, Math.PI * 2); ctx.fill(); }

  gauge(ctx, 104, 744, 46, p.speed, 220, 'SPEED kt', '', '#ff8c42');
  gauge(ctx, 268, 744, 46, p.y * 2400, 3000, 'ALTITUDE ft', '', '#6ee7d8');
  gauge(ctx, 432, 744, 46, p.heading, 360, 'HEADING', '°', '#ffd166');

  barGauge(ctx, 540, 712, 190, state.fuel / 100, 'FUEL', '#ffb703');
  barGauge(ctx, 540, 758, 190, state.hull / 100, 'HULL', '#3fd68f');

  text(ctx, 'SCORE', 822, 700, 16, '#ffdf9e', 'left');
  text(ctx, String(state.score).padStart(5, '0'), 822, 734, 44, '#fff6e0', 'left', 900);
  const comboColor = state.combo >= 3 ? '#ffe98a' : '#cdbcf5';
  text(ctx, `COMBO x${Math.max(1, state.combo)}`, 822, 772, 24, comboColor, 'left', 900);

  // Wind readout with a direction arrow.
  text(ctx, 'WIND', 1064, 700, 16, '#ffdf9e', 'left');
  const windKt = Math.round(Math.abs(state.wind) * 34);
  ctx.save(); ctx.translate(1084, 736);
  ctx.rotate(state.wind >= 0 ? 0 : Math.PI);
  ctx.fillStyle = windKt > 12 ? '#ffb3a6' : '#aef2e8';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-8, -13); ctx.lineTo(0, 0); ctx.lineTo(-8, 13); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${windKt} kt`, 1130, 738, 30, '#fff6e0', 'left', 900);
  text(ctx, state.hasParcel ? 'PARCEL READY' : 'PARCEL AWAY', 1064, 774, 17,
    state.hasParcel ? '#aef2c0' : '#ffb3a6', 'left');
}

function drawCompassStrip(ctx, state) {
  const x = 490, y = 26, w = 300, h = 44;
  roundedPanel(ctx, x, y, w, h, 12, 'rgba(36,17,63,0.78)', 'rgba(255,207,63,0.75)');
  const heading = state.plane.heading;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 9); ctx.clip();
  for (let d = -60; d <= 60; d += 30) {
    const deg = ((Math.round(heading / 30) * 30 + d) % 360 + 360) % 360;
    const px = x + w / 2 + d * 2.0;
    const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg / 10);
    text(ctx, label, px, y + h / 2, deg % 90 === 0 ? 21 : 16, deg % 90 === 0 ? '#ffe98a' : '#cdbcf5', 'center');
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 8, y + 2); ctx.lineTo(x + w / 2 + 8, y + 2); ctx.lineTo(x + w / 2, y + 14); ctx.closePath(); ctx.fill();
}

function drawMissionPlate(ctx, state) {
  roundedPanel(ctx, 26, 24, 372, 158, 16, 'rgba(36,17,63,0.8)', 'rgba(255,207,63,0.85)');
  text(ctx, 'SUNSET', 48, 66, 56, '#fff6e0', 'left', 900);
  text(ctx, 'COURIER', 48, 122, 56, PALETTE.gold, 'left', 900);
  const route = state.world.route;
  text(ctx, `Route ${route.id}: ${route.name}`, 48, 162, 20, '#aef2e8', 'left');
}

function drawRainAndSpeed(ctx, state, boost) {
  const route = state.world.route;
  const t = state.renderT || 0;
  if (route.rain) {
    ctx.strokeStyle = 'rgba(190,230,255,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = ((hash(i * 3) * 1400 - t * 420) % 1400 + 1400) % 1400 - 60;
      const y = ((hash(i * 7) * 820 + t * 880) % 820);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 13, y + 34); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(40,50,90,0.18)'; ctx.fillRect(0, 0, W, H);
  }
  if (boost || state.plane.speed > 168) {
    ctx.strokeStyle = 'rgba(255,246,224,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const y = hash(i * 13) * 640 + 20;
      const x = ((hash(i * 19) * 1500 - t * 1500) % 1500 + 1500) % 1500 - 110;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 74, y); ctx.stroke();
    }
  }
}

function drawScene(ctx, state) {
  drawSunsetSky(ctx, state);
  drawSparklingSea(ctx, state);
  // Islands far to near so nearer land overlaps correctly.
  const islands = [...state.world.islands]
    .filter((i) => i.z > state.plane.z - 30 && i.z < state.plane.z + 1500)
    .sort((a, b) => b.z - a.z);
  for (const island of islands) drawIsland(ctx, state, island);

  // Objectives far to near.
  const objectives = [...state.world.objectives]
    .filter((o) => !o.done && o.z > state.plane.z - 20 && o.z < state.plane.z + 1100)
    .sort((a, b) => a.z - b.z).slice(0, 3).sort((a, b) => b.z - a.z);
  const next = nextObjective(state.world, state.plane.z);
  for (const objective of objectives) {
    if (objective.kind === 'ring') {
      const p = projectWorld(state, objective.x, objective.y, objective.z);
      if (p) drawGoldRing(ctx, p.x, p.y, objective.radius * p.f, state, objective === next);
    } else if (objective.kind === 'drop') drawDropZone(ctx, state, objective);
    else drawRunway(ctx, state, objective);
  }
  drawFallingParcel(ctx, state);

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,233,138,${state.flash * 0.22})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function planeScreenPosition(state) {
  return {
    x: 432 + state.plane.x * 300,
    y: 516 - (state.plane.y - 0.52) * 250,
  };
}

function drawFloatersAndMessage(ctx, state) {
  for (const floater of state.floaters) {
    const alpha = clamp(1.6 - floater.t, 0, 1);
    ctx.globalAlpha = alpha;
    text(ctx, floater.text, floater.x * W, (floater.y - floater.t * 0.05) * H, 42, floater.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (state.messageT > 0 && state.message) {
    roundedPanel(ctx, 390, 86, 500, 46, 12, 'rgba(36,17,63,0.82)', 'rgba(174,242,232,0.8)');
    text(ctx, state.message, 640, 110, 21, '#eafff8', 'center');
  }
}

function button(ctx, state, id, x, y, w, h, label, fill = '#c93b2e', size = 25) {
  roundedPanel(ctx, x, y, w, h, 14, fill, 'rgba(255,246,224,0.9)');
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, '#fff6e0', 'center', 900);
  state.buttons.push({ id, x, y, w, h });
}

function drawTitleScreen(ctx, state) {
  drawScene(ctx, state);
  const pos = planeScreenPosition(state);
  drawCourierPlane(ctx, state, pos.x, pos.y - 40, 0.92);
  drawObjectiveArrow(ctx, state, pos.x, pos.y - 40);
  // Title block top-left, controls top-right, routes along the bottom.
  text(ctx, 'SUNSET', 54, 92, 92, '#fff6e0', 'left', 900);
  text(ctx, 'COURIER', 54, 182, 92, PALETTE.gold, 'left', 900);
  roundedPanel(ctx, 50, 228, 560, 74, 14, 'rgba(36,17,63,0.82)', 'rgba(255,207,63,0.8)');
  text(ctx, 'Thread gold rings and drop parcels island to island', 72, 252, 22, '#eafff8', 'left');
  text(ctx, 'before the last light fades over the archipelago.', 72, 282, 22, '#eafff8', 'left');

  roundedPanel(ctx, 856, 44, 378, 196, 16, 'rgba(36,17,63,0.85)', 'rgba(174,242,232,0.8)');
  text(ctx, 'HOW TO FLY', 884, 76, 24, '#aef2e8', 'left', 900);
  const lines = ['Arrows / WASD — pitch and roll', 'Mouse — bank toward pointer',
    'Shift — throttle up and boost', 'Ctrl — throttle down',
    'Space / click — drop parcel', 'P pause · M mute · H help'];
  lines.forEach((line, i) => text(ctx, line, 884, 112 + i * 23, 19, '#fff6e0', 'left', 600));

  state.world && [1, 2, 3].forEach((routeId, i) => {
    const route = [null,
      { name: 'Calm Post', tag: 'Rings + 2 deliveries' },
      { name: 'Squall Run', tag: 'Rain and crosswind' },
      { name: 'Dusk Final', tag: 'Beacons + landing' }][routeId];
    const x = 54 + i * 402, y = 588;
    const selected = state.routeId === routeId;
    roundedPanel(ctx, x, y, 378, 104, 16,
      selected ? 'rgba(122,45,30,0.94)' : 'rgba(36,17,63,0.88)',
      selected ? PALETTE.gold : 'rgba(205,188,245,0.7)');
    text(ctx, `ROUTE ${routeId}`, x + 24, y + 28, 18, '#aef2e8', 'left', 900);
    text(ctx, route.name, x + 24, y + 60, 31, '#fff6e0', 'left', 900);
    text(ctx, route.tag, x + 24, y + 88, 18, '#ffdf9e', 'left', 600);
    for (let s = 0; s < 3; s++) {
      text(ctx, '★', x + 292 + s * 30, y + 34, 27,
        s < state.stars[routeId - 1] ? PALETTE.gold : 'rgba(205,188,245,0.4)', 'center', 900);
    }
    state.buttons.push({ id: 'route', route: routeId, x, y, w: 378, h: 104 });
  });
  button(ctx, state, 'start', 490, 714, 300, 62, '▶  START FLYING', '#c93b2e', 27);
}

function drawEndScreen(ctx, state) {
  drawScene(ctx, state);
  const pos = planeScreenPosition(state);
  drawCourierPlane(ctx, state, 300, 470, 0.78);
  const complete = state.screen === 'complete';
  roundedPanel(ctx, 430, 92, 720, 500, 24, 'rgba(36,17,63,0.9)', complete ? PALETTE.gold : '#ff8c7a');
  text(ctx, complete ? 'ROUTE COMPLETE' : 'FLIGHT OVER', 790, 158, 52,
    complete ? '#fff6e0' : '#ffb3a6', 'center', 900);
  const subtitle = complete
    ? (state.landingVerdict || 'Every parcel home before dark')
    : state.crashReason;
  text(ctx, subtitle, 790, 208, 27, '#aef2e8', 'center');
  if (complete) {
    const stars = state.stars[state.routeId - 1];
    for (let s = 0; s < 3; s++) {
      text(ctx, '★', 700 + s * 92, 292, 92, s < stars ? PALETTE.gold : 'rgba(205,188,245,0.35)', 'center', 900);
    }
  } else {
    text(ctx, '✕', 790, 292, 92, '#ff8c7a', 'center', 900);
  }
  const mins = Math.floor(state.time / 60), secs = Math.floor(state.time % 60);
  const rows = [
    ['Score', String(state.score)], ['Rings threaded', String(state.ringsHit)],
    ['Parcels delivered', String(state.parcels)], ['Best combo', `x${Math.max(1, state.bestCombo)}`],
    ['Hull remaining', `${Math.round(state.hull)}%`],
    ['Time', `${mins}:${String(secs).padStart(2, '0')}`],
  ];
  rows.forEach(([label, value], i) => {
    const x = 520 + (i % 2) * 330, y = 382 + Math.floor(i / 2) * 52;
    text(ctx, label, x, y, 20, '#cdbcf5', 'left', 600);
    text(ctx, value, x + 248, y, 27, '#fff6e0', 'right', 900);
  });
  button(ctx, state, 'again', 510, 516, 260, 56, complete && state.routeId < 3 ? 'NEXT ROUTE' : 'FLY AGAIN');
  button(ctx, state, 'routes', 800, 516, 260, 56, 'ROUTE SELECT', '#2e7fb8');
}

function drawHelpOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(18,6,36,0.72)'; ctx.fillRect(0, 0, W, H);
  roundedPanel(ctx, 300, 110, 680, 520, 22, 'rgba(36,17,63,0.97)', PALETTE.gold);
  text(ctx, 'SUNSET COURIER', 640, 166, 42, '#fff6e0', 'center', 900);
  const route = state.world.route;
  routeGoals(route).forEach((goal, i) =>
    text(ctx, `•  ${goal}`, 640, 222 + i * 34, 23, '#aef2e8', 'center'));
  const lines = [
    'Arrows / WASD — pitch and roll      Mouse — bank to pointer',
    'Shift — throttle up + boost          Ctrl — throttle down',
    'Space / click — drop the parcel over a DROP target',
    'Clean rings build combo; clipping a ring dents the hull.',
    'Boost burns fuel fast. Too slow while climbing = stall.',
    'Squall gusts push you sideways — watch the WIND arrow.',
    'Final route: line up, slow down, sink gently to land.',
    'P pause · M mute · H close help',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 348 + i * 33, 20, '#fff6e0', 'center', 600));
  button(ctx, state, 'closeHelp', 530, 648 - 84, 220, 52, 'BACK TO FLYING', '#2e7fb8', 21);
}

export function renderGame(ctx, state) {
  state.buttons = [];
  ctx.save();
  if (state.shake > 0.02) {
    const s = state.shake * 11;
    ctx.translate(Math.sin(state.renderT * 61) * s, Math.cos(state.renderT * 53) * s);
  }
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state);
  } else if (state.screen === 'complete' || state.screen === 'crash') {
    drawEndScreen(ctx, state);
  } else {
    drawScene(ctx, state);
    const pos = planeScreenPosition(state);
    drawObjectiveArrow(ctx, state, pos.x, pos.y);
    drawCourierPlane(ctx, state, pos.x, pos.y, 1.02);
    drawRainAndSpeed(ctx, state, state.boosting);
    drawMissionPlate(ctx, state);
    drawCompassStrip(ctx, state);
    drawFloatersAndMessage(ctx, state);
    drawCockpitInstruments(ctx, state);
    if (state.paused) {
      ctx.fillStyle = 'rgba(18,6,36,0.55)'; ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', 640, 360, 76, '#fff6e0', 'center', 900);
      text(ctx, 'Press P to keep flying', 640, 430, 26, '#aef2e8', 'center');
    }
  }
  if (state.help) drawHelpOverlay(ctx, state);
  ctx.restore();
}
