// Mission scoring: ring passes, parcel accuracy, landing judgement, stars.
import { SCORE } from './config.js';

export function routeGoals(route) {
  const goals = [`Thread ${route.rings} gold rings`, `Deliver ${route.deliveries} parcel${route.deliveries > 1 ? 's' : ''}`];
  if (route.rain) goals.push('Ride out the squall crosswind');
  if (route.landing) goals.push('Land gently on Lantern Strip');
  return goals;
}

export function judgeRingPass(plane, ring) {
  const dx = plane.x - ring.x;
  const dy = plane.y - ring.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= ring.radius * 0.72) return { verdict: 'clean', dist };
  if (dist <= ring.radius) return { verdict: 'clip', dist };
  return { verdict: 'miss', dist };
}

export function scoreParcelDrop(lateralError, timingError) {
  const error = Math.hypot(lateralError, timingError / 90);
  if (error < 0.22) return { verdict: 'BULLSEYE!', points: SCORE.bullseye, fuel: 9 };
  if (error < 0.55) return { verdict: 'Delivered', points: SCORE.nearDrop, fuel: 5 };
  return { verdict: 'Splash landing', points: SCORE.splashDrop, fuel: 0 };
}

export function judgeLanding(plane) {
  // A good touchdown: aligned, low, gentle sink, controlled speed.
  const aligned = Math.abs(plane.x) < 0.45;
  const gentle = plane.vy > -0.34;
  const controlled = plane.speed < 132;
  if (!aligned) return { verdict: 'Off the strip', points: 0, crash: true };
  if (gentle && controlled) return { verdict: 'Smooth landing', points: SCORE.smoothLanding, crash: false };
  if (plane.vy > -0.62 && plane.speed < 165) return { verdict: 'Bumpy landing', points: SCORE.bumpyLanding, crash: false };
  return { verdict: 'Hard landing', points: 0, crash: true };
}

export function starsForRoute(score, hull, seconds, route) {
  let stars = 1;
  const strong = route.rings * 250 + route.deliveries * 450;
  if (score >= strong * 0.72 && hull >= 45) stars = 2;
  if (score >= strong * 0.95 && hull >= 72 && seconds <= route.parTime) stars = 3;
  return stars;
}

export function comboPoints(base, combo) {
  return base + Math.max(0, combo - 1) * 50;
}
