// Deterministic demo states for screenshots: real renders of the game,
// staged through the same state the player flies with. No compositing.
import { startRoute } from './state.js';

function stageRing(state, index, dz, x, y) {
  const ring = state.world.objectives.filter((o) => o.kind === 'ring')[index];
  if (ring) { ring.z = state.plane.z + dz; ring.x = x; ring.y = y; ring.done = false; }
  return ring;
}

function stageDrop(state, dz, x) {
  const drop = state.world.objectives.find((o) => o.kind === 'drop' && !o.done);
  if (drop) { drop.z = state.plane.z + dz; drop.x = x; }
  return drop;
}

export function applyDemoShot(state, shot) {
  state.demo = shot;
  state.renderT = 7.25;
  if (shot === 'cover') {
    startRoute(state, 1);
    Object.assign(state.plane, { x: -0.55, y: 0.52, z: 420, speed: 142, heading: 274, bank: -0.18, throttle: 0.72 });
    state.score = 1750; state.combo = 3; state.bestCombo = 3;
    state.fuel = 78; state.hull = 92; state.wind = 0.14; state.time = 41;
    state.message = ''; state.messageT = 0; state.hasParcel = true;
    stageRing(state, 0, 62, 0.62, 0.8);
    stageRing(state, 1, 235, 1.5, 0.98);
    stageDrop(state, 760, 0.3);
  } else if (shot === 'title') {
    startRoute(state, 1);
    state.screen = 'title';
    state.stars = [2, 0, 0];
    Object.assign(state.plane, { x: -0.42, y: 0.6, z: 420, speed: 118, heading: 274, bank: -0.12 });
    stageRing(state, 0, 84, 0.78, 0.82);
    stageDrop(state, 780, 0.3);
    stageRing(state, 1, 330, 1.3, 0.85);
  } else if (shot === 'gate') {
    startRoute(state, 2);
    Object.assign(state.plane, { x: -0.28, y: 0.56, z: 900, speed: 156, heading: 281, bank: 0.3, throttle: 0.85 });
    state.score = 2300; state.combo = 3; state.bestCombo = 4;
    state.fuel = 61; state.hull = 76; state.wind = 0.64; state.time = 58;
    state.flash = 0.65; state.hasParcel = true;
    state.message = 'Squall gust — correct into the wind'; state.messageT = 3;
    state.floaters = [{ text: '+250  COMBO x3', color: '#ffe98a', t: 0.25, x: 0.63, y: 0.3 }];
    stageRing(state, 0, 58, 0.42, 0.78);
    stageRing(state, 1, 300, 1.15, 0.8);
    stageDrop(state, 250, 0.15);
  } else if (shot === 'end') {
    startRoute(state, 3);
    state.screen = 'complete';
    state.stars = [3, 2, 3];
    Object.assign(state.plane, { x: -0.62, y: 0.5, z: 2100, speed: 96, heading: 270, bank: -0.08 });
    state.score = 4850; state.combo = 5; state.bestCombo = 5;
    state.fuel = 34; state.hull = 88; state.wind = 0.1; state.time = 96;
    state.ringsHit = 7; state.parcels = 1;
    state.landingVerdict = 'Smooth landing on Lantern Strip';
    for (const objective of state.world.objectives) objective.done = true;
  }
  state.renderT = 7.25;
  return state;
}

export const SHOT_NAMES = ['cover', 'title', 'gate', 'end'];
