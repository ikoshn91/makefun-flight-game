// The archipelago: deterministic islands, objectives and drop zones.
import { ROUTES } from './config.js';

// Small seeded generator so every route layout is stable and testable.
export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ISLAND_NAMES = ['Tern Cay', 'Mango Isle', 'Lantern Rock', 'Palm Post',
  'Coral Rest', 'Gull Shoal', 'Ember Atoll', 'Postmaster Isle'];

export function buildArchipelago(routeId) {
  const route = ROUTES[routeId - 1];
  const rnd = seededRandom(7000 + routeId * 131);
  const objectives = [];
  let z = 260;
  let dropsLeft = route.deliveries;
  const total = route.rings + route.deliveries;
  for (let i = 0; i < total; i++) {
    // Spread deliveries through the route instead of bunching them.
    const wantDrop = dropsLeft > 0 &&
      (i === Math.floor(total / 3) || i === Math.floor((2 * total) / 3) || i === total - 1 && dropsLeft > 0);
    if (wantDrop) {
      dropsLeft--;
      objectives.push({
        kind: 'drop', z, x: (rnd() * 1.1 - 0.55), y: 0,
        name: ISLAND_NAMES[(i + routeId) % ISLAND_NAMES.length],
        done: false, result: '',
      });
    } else {
      objectives.push({
        kind: 'ring', z,
        x: Math.sin(i * 1.7 + routeId) * 0.62 + (rnd() - 0.5) * 0.25,
        y: 0.55 + Math.sin(i * 2.3) * 0.28,
        radius: 0.62 * route.ringScale, done: false, result: '',
      });
    }
    z += route.spacing + rnd() * 30;
  }
  if (route.landing) {
    objectives.push({ kind: 'landing', z: z + 120, x: 0, y: 0, name: 'Lantern Strip', done: false, result: '' });
  }
  // Decorative islands fill the sea on both sides of the flight path.
  const islands = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    islands.push({
      z: 120 + i * 95 + rnd() * 60,
      x: side * (1.5 + rnd() * 2.6),
      size: 0.7 + rnd() * 1.5,
      palms: 2 + Math.floor(rnd() * 4),
      lighthouse: i % 9 === 4,
      huts: Math.floor(rnd() * 3),
      seed: Math.floor(rnd() * 100000),
    });
  }
  // Objective islands sit under every drop zone and the landing strip.
  for (const o of objectives) {
    if (o.kind !== 'ring') {
      islands.push({ z: o.z, x: o.x, size: 1.9, palms: 5, lighthouse: o.kind === 'landing', huts: 3, seed: 4242 + o.z, objective: true });
    }
  }
  return { route, objectives, islands, finishZ: z + 260 };
}

export function islandDropZones(world) {
  return world.objectives.filter((o) => o.kind === 'drop');
}

export function nextObjective(world, planeZ) {
  return world.objectives.find((o) => !o.done && o.z > planeZ - 40) || null;
}
