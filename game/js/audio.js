// All sound is generated with WebAudio after the first user gesture.
export function createAudioEngine(state) {
  let ctx = null, engineOsc = null, engineGain = null, padNodes = [];

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    // Soft sunset pad: two detuned triangles under everything.
    for (const freq of [196, 294]) {
      const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
      const gain = ctx.createGain(); gain.gain.value = 0.012;
      osc.connect(gain).connect(ctx.destination); osc.start(); padNodes.push(osc);
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.14, slideTo = null, delay = 0) {
    if (state.muted || !ensureContext()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination); osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensureContext(); },
    engineHum(throttle, flying) {
      if (!ctx || !engineOsc) return;
      const target = state.muted || !flying ? 0 : 0.018 + throttle * 0.035;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 68, ctx.currentTime, 0.12);
    },
    ringChime(combo) {
      const base = 523 * Math.pow(1.059, Math.min(combo, 8));
      tone(base, 0.22, 'sine', 0.16); tone(base * 1.5, 0.3, 'sine', 0.13, null, 0.07);
      tone(base * 2, 0.36, 'triangle', 0.1, null, 0.14);
    },
    dropWhistle() { tone(1400, 0.55, 'sine', 0.07, 420); },
    splash() { tone(300, 0.4, 'triangle', 0.12, 90); },
    thud() { tone(110, 0.25, 'square', 0.1, 55); },
    warningBeep() { tone(880, 0.14, 'square', 0.06); tone(880, 0.14, 'square', 0.06, null, 0.2); },
    crashSplash() { tone(220, 0.9, 'sawtooth', 0.14, 40); tone(500, 0.6, 'triangle', 0.1, 80, 0.1); },
    winFanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.15, null, i * 0.13)); },
    click() { tone(660, 0.08, 'triangle', 0.08); },
  };
}
