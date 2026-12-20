// One mutable game state, created fresh per route. No hidden globals.
import { buildArchipelago } from './world.js';

export function createGameState() {
  return {
    screen: 'title', // title | play | complete | crash
    paused: false, help: false, muted: false,
    routeId: 1, world: buildArchipelago(1),
    plane: freshPlane(), score: 0, combo: 0, bestCombo: 0,
    fuel: 100, hull: 100, time: 0, parcels: 0, ringsHit: 0,
    wind: 0, windGust: 0, message: '', messageT: 0, floaters: [],
    parcel: null, hasParcel: true, flash: 0, shake: 0, splash: 0,
    landingVerdict: '', crashReason: '', stars: [0, 0, 0], demo: null,
    pointer: { x: 0.5, y: 0.45, active: false },
  };
}

export function freshPlane() {
  return {
    x: -0.18, y: 0.52, z: 0, vx: 0, vy: 0, speed: 118,
    bank: 0, pitch: 0, throttle: 0.55, heading: 274, prop: 0,
  };
}

export function startRoute(state, routeId) {
  state.routeId = routeId;
  state.world = buildArchipelago(routeId);
  state.plane = freshPlane();
  state.screen = 'play';
  state.paused = false; state.help = false;
  state.score = 0; state.combo = 0; state.bestCombo = 0;
  state.fuel = 100; state.hull = 100; state.time = 0;
  state.parcels = 0; state.ringsHit = 0;
  state.message = state.world.route.name + ' — follow the gold rings';
  state.messageT = 3.2; state.floaters = [];
  state.parcel = null; state.hasParcel = true;
  state.flash = 0; state.shake = 0; state.splash = 0;
  state.landingVerdict = ''; state.crashReason = '';
  return state;
}
