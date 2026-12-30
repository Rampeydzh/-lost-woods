const GAME_INPUT_CODES = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'KeyF', 'KeyE', 'KeyC', 'KeyX', 'KeyB', 'KeyM', 'KeyP', 'KeyR', 'Escape', 'Space', 'Tab',
]);

export function isGameControlKey(code) {
  return GAME_INPUT_CODES.has(code);
}

export function getViewportMetrics(width, height, devicePixelRatio = 1, maxPixelRatio = 1.45) {
  const safeWidth = Number.isFinite(width) && width > 0 ? Math.floor(width) : 1;
  const safeHeight = Number.isFinite(height) && height > 0 ? Math.floor(height) : 1;
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const safeMaxDpr = Number.isFinite(maxPixelRatio) && maxPixelRatio > 0 ? Math.max(1, maxPixelRatio) : 1.45;
  return {
    width: Math.max(1, safeWidth),
    height: Math.max(1, safeHeight),
    pixelRatio: Math.max(1, Math.min(safeDpr, safeMaxDpr)),
  };
}
