// Keyboard and mouse input, plus clickable screen buttons.
export function createInput(canvas, state, actions) {
  const keys = new Set();
  const input = { steerX: 0, steerY: 0, throttleUp: false, throttleDown: false, boost: false };

  function refreshAxes() {
    input.steerX = (keys.has('arrowright') || keys.has('d') ? 1 : 0) -
      (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    input.steerY = (keys.has('arrowup') || keys.has('w') ? 1 : 0) -
      (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
    input.throttleUp = keys.has('shift');
    input.throttleDown = keys.has('control');
    input.boost = keys.has('shift') && (keys.has('arrowup') || keys.has('w'));
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    keys.add(key); refreshAxes(); actions.unlockAudio();
    if (key === ' ') actions.drop();
    if (key === 'p' || key === 'escape') actions.togglePause();
    if (key === 'm') actions.toggleMute();
    if (key === 'h' || key === '?') actions.toggleHelp();
    if (key === 'enter') actions.confirm();
    if (key === '1' || key === '2' || key === '3') actions.pickRoute(Number(key));
  });
  window.addEventListener('keyup', (event) => { keys.delete(event.key.toLowerCase()); refreshAxes(); });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  }
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    state.pointer.x = point.x; state.pointer.y = point.y; state.pointer.active = state.screen === 'play';
  });
  canvas.addEventListener('pointerleave', () => { state.pointer.active = false; });
  canvas.addEventListener('pointerdown', (event) => {
    actions.unlockAudio();
    const point = canvasPoint(event);
    actions.click(point.x * 1280, point.y * 800);
  });
  return input;
}
