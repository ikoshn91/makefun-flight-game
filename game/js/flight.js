// Flight model: throttle, bank, stall, wind, fuel and hull consequences.
import { FLIGHT } from './config.js';
import { judgeRingPass, scoreParcelDrop, judgeLanding, comboPoints, starsForRoute } from './missions.js';
import { nextObjective } from './world.js';

export function stallAndWindModel(state, dt) {
  const p = state.plane;
  const route = state.world.route;
  // Gusts breathe in and out; the squall route pushes hard sideways.
  state.windGust = Math.sin(state.time * 0.7 + p.z * 0.004) * route.wind;
  state.wind = state.windGust + (route.rain ? Math.sin(state.time * 2.1) * 0.18 : 0);
  p.vx += state.wind * dt * 0.55;
  const stalling = p.speed < FLIGHT.stallSpeed && p.vy > 0.02;
  if (stalling) {
    p.vy -= dt * 0.9;
    if (state.messageT <= 0) { state.message = 'STALL — nose down, add throttle'; state.messageT = 1.2; }
  }
  return stalling;
}

export function updatePlanePhysics(state, input, dt) {
  const p = state.plane;
  const boost = input.boost && state.fuel > 0;
  const targetThrottle = input.throttleUp ? 1 : input.throttleDown ? 0.18 : 0.55;
  p.throttle += (targetThrottle - p.throttle) * Math.min(1, dt * 2.4);
  const targetSpeed = FLIGHT.minSpeed + p.throttle * (FLIGHT.maxSpeed - FLIGHT.minSpeed) + (boost ? 26 : 0);
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (boost ? 1.5 : 0.8));
  if (state.fuel <= 0) p.speed = Math.max(34, p.speed - dt * 16);

  let steerX = input.steerX;
  let steerY = input.steerY;
  if (state.pointer.active) {
    steerX += (state.pointer.x - 0.5) * 1.7;
    steerY += (0.45 - state.pointer.y) * 1.5;
  }
  const authority = 0.55 + (p.speed / FLIGHT.maxSpeed) * 0.75; // answers at every speed
  p.vx += steerX * authority * dt * 2.1;
  p.vy += steerY * authority * dt * 1.55;
  p.vx *= Math.pow(0.12, dt); p.vy *= Math.pow(0.16, dt);
  stallAndWindModel(state, dt);
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.x = Math.max(-FLIGHT.lateralLimit, Math.min(FLIGHT.lateralLimit, p.x));
  p.y = Math.min(FLIGHT.ceiling, p.y);
  p.bank += ((Math.max(-1, Math.min(1, p.vx * 1.5)) * 0.62) - p.bank) * Math.min(1, dt * 6);
  p.pitch += ((Math.max(-1, Math.min(1, p.vy * 1.6)) * 0.3) - p.pitch) * Math.min(1, dt * 6);
  p.heading = (274 + p.x * 14 + p.vx * 22 + 360) % 360;
  p.prop += dt * (14 + p.throttle * 46);
  p.z += p.speed * dt * 0.62;

  state.fuel = Math.max(0, state.fuel - dt * (boost ? FLIGHT.fuelBurnBoost : FLIGHT.fuelBurnCruise * (0.5 + p.throttle)));
  state.time += dt;
  return { boost };
}

export function dropParcel(state, audio) {
  if (!state.hasParcel || state.parcel || state.screen !== 'play') return false;
  state.hasParcel = false;
  state.parcel = { x: state.plane.x, y: state.plane.y, z: state.plane.z, vy: 0, vz: state.plane.speed * 0.62 };
  audio.dropWhistle();
  return true;
}

function addFloater(state, text, color) {
  state.floaters.push({ text, color, t: 0, x: 0.62, y: 0.34 });
}

function damage(state, amount, why, audio) {
  state.hull = Math.max(0, state.hull - amount);
  state.shake = Math.min(1, state.shake + 0.55);
  state.message = why; state.messageT = 2.2;
  audio.thud();
  if (state.hull <= 0) crashRoute(state, 'Hull broken', audio);
}

export function crashRoute(state, reason, audio) {
  if (state.screen !== 'play') return;
  state.screen = 'crash';
  state.crashReason = reason;
  state.splash = 1; state.shake = 1;
  audio.crashSplash();
}

export function completeRoute(state, audio) {
  const route = state.world.route;
  state.score += Math.round(state.hull) * 6;
  const stars = starsForRoute(state.score, state.hull, state.time, route);
  state.stars[route.id - 1] = Math.max(state.stars[route.id - 1], stars);
  state.screen = 'complete';
  audio.winFanfare();
}

export function updateObjectives(state, audio, dt) {
  const p = state.plane;
  const objective = nextObjective(state.world, p.z);

  // A falling parcel lands where physics takes it, then scores.
  if (state.parcel) {
    const parcel = state.parcel;
    parcel.vy -= dt * 1.5; parcel.y += parcel.vy * dt; parcel.z += parcel.vz * dt;
    parcel.vz *= Math.pow(0.25, dt);
    if (parcel.y <= 0.02) {
      const drop = state.world.objectives.find((o) => o.kind === 'drop' && !o.done);
      if (drop && Math.abs(parcel.z - drop.z) < 130) {
        const scored = scoreParcelDrop(parcel.x - drop.x, parcel.z - drop.z);
        drop.done = true; drop.result = scored.verdict;
        state.score += scored.points; state.parcels++;
        state.fuel = Math.min(100, state.fuel + scored.fuel);
        addFloater(state, `${scored.verdict} +${scored.points}`, '#aef2c0');
        state.message = `${drop.name}: ${scored.verdict.toLowerCase()}`;
        state.messageT = 2.6;
        if (scored.fuel) audio.ringChime(2); else audio.splash();
      } else {
        addFloater(state, 'Parcel lost at sea', '#ffb3a6');
        audio.splash();
      }
      state.parcel = null; state.hasParcel = true; // next parcel winched up
    }
  }

  if (!objective) {
    if (!state.world.route.landing && p.z > state.world.finishZ - 240) completeRoute(state, audio);
    return;
  }

  if (objective.kind === 'ring' && p.z >= objective.z) {
    const judged = judgeRingPass(p, objective);
    objective.done = true; objective.result = judged.verdict;
    if (judged.verdict === 'miss') {
      state.combo = 0;
      state.message = 'Ring missed — combo lost'; state.messageT = 2;
      audio.warningBeep();
    } else {
      state.combo++; state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.ringsHit++;
      const points = comboPoints(250, state.combo);
      state.score += points; state.flash = 1;
      addFloater(state, `+${points}  COMBO x${state.combo}`, '#ffe98a');
      audio.ringChime(state.combo);
      if (judged.verdict === 'clip') damage(state, 9, 'Clipped the ring — hull dented', audio);
    }
  }

  if (objective.kind === 'drop' && p.z > objective.z + 150 && !objective.done) {
    objective.done = true; objective.result = 'missed';
    state.combo = 0;
    state.message = `Flew past ${objective.name} — parcel undelivered`; state.messageT = 2.4;
  }

  if (objective.kind === 'landing' && p.z >= objective.z) {
    if (p.y > 0.34) {
      // Still high over the strip: one go-around, then the light fades.
      objective.z += 520;
      state.message = 'Too high — go around, descend gently'; state.messageT = 2.6;
      state.fuel = Math.max(0, state.fuel - 6);
    } else {
      const judged = judgeLanding(p);
      objective.done = true; objective.result = judged.verdict;
      state.landingVerdict = judged.verdict;
      state.score += judged.points;
      if (judged.crash) crashRoute(state, judged.verdict, audio);
      else completeRoute(state, audio);
    }
  }

  // Sea and fuel are always deciding things in the background.
  if (p.y <= FLIGHT.seaLevel) {
    if (objective.kind === 'landing' && Math.abs(p.x) < 0.45) {
      const judged = judgeLanding(p);
      state.landingVerdict = judged.verdict; state.score += judged.points;
      if (judged.crash) crashRoute(state, judged.verdict, audio); else completeRoute(state, audio);
    } else {
      state.splash = 1;
      crashRoute(state, 'Ditched in the sea', audio);
    }
  }
  if (state.fuel <= 0 && p.speed < 46 && p.y < 0.2) crashRoute(state, 'Out of fuel', audio);
}
