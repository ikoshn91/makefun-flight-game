// Sunset Courier entry point: game loop, screen actions, demo shots.
import { createGameState, startRoute } from './state.js';
import { updatePlanePhysics, updateObjectives, dropParcel } from './flight.js';
import { createAudioEngine } from './audio.js';
import { createInput } from './input.js';
import { renderGame } from './render.js';
import { applyDemoShot } from './shots.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const state = createGameState();
state.renderT = 0;
const audio = createAudioEngine(state);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyDemoShot(state, shot);

function clickButton(x, y) {
  const hit = [...(state.buttons || [])].reverse()
    .find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (!hit) return false;
  audio.click();
  if (hit.id === 'route') { state.routeId = hit.route; startRoute(state, hit.route); state.screen = 'title'; }
  if (hit.id === 'start') startRoute(state, state.routeId);
  if (hit.id === 'again') startRoute(state, state.screen === 'complete' && state.routeId < 3 ? state.routeId + 1 : state.routeId);
  if (hit.id === 'routes') { const keep = state.routeId; startRoute(state, keep); state.screen = 'title'; }
  if (hit.id === 'closeHelp') state.help = false;
  return true;
}

const actions = {
  unlockAudio: () => audio.unlock(),
  drop: () => { if (state.screen === 'play' && !state.paused) dropParcel(state, audio); },
  togglePause: () => { if (state.screen === 'play') state.paused = !state.paused; },
  toggleMute: () => { state.muted = !state.muted; },
  toggleHelp: () => { state.help = !state.help; },
  confirm: () => {
    if (state.screen === 'title') startRoute(state, state.routeId);
    else if (state.screen === 'complete' || state.screen === 'crash') actions.click(640, 544);
  },
  pickRoute: (routeId) => {
    if (state.screen === 'title') { state.routeId = routeId; startRoute(state, routeId); state.screen = 'title'; }
  },
  click: (x, y) => {
    if (clickButton(x, y)) return;
    if (state.screen === 'play' && !state.paused && !state.help) dropParcel(state, audio);
  },
};
const input = createInput(canvas, state, actions);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.demo) {
    state.renderT += dt;
    if (state.screen === 'play' && !state.paused && !state.help) {
      const { boost } = updatePlanePhysics(state, input, dt);
      state.boosting = boost;
      updateObjectives(state, audio, dt);
    } else if (state.screen === 'title') {
      state.plane.prop += dt * 18;
      state.plane.z += dt * 14; // slow drift so the title scene lives
    }
    state.messageT = Math.max(0, state.messageT - dt);
    state.flash = Math.max(0, state.flash - dt * 2.4);
    state.shake = Math.max(0, state.shake - dt * 2.2);
    for (const floater of state.floaters) floater.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.7);
    audio.engineHum(state.plane.throttle, state.screen === 'play' && !state.paused);
  }
  renderGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless play-tests; harmless in normal play.
window.sunsetCourier = { state, startRoute: (id) => startRoute(state, id), dropParcel: () => dropParcel(state, audio) };
