export function createSurvivalState(saved = {}) {
  const bounded = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback;
  return {
    health: bounded(saved.health, 100),
    hunger: bounded(saved.hunger, 100),
    stamina: bounded(saved.stamina, 100),
    warmth: bounded(saved.warmth, 100),
  };
}

export function tickSurvival(state, dt, sprinting = false, weather = 0, sheltered = false) {
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
  const rain = Number.isFinite(weather) ? Math.max(0, Math.min(1, weather)) : 0;
  state.hunger = Math.max(0, state.hunger - step * (0.012 + (sprinting ? 0.008 : 0)));
  state.stamina = Math.max(0, Math.min(100, state.stamina + step * (sprinting ? -18 : 13)));
  state.warmth = Math.max(0, Math.min(100, state.warmth + step * (sheltered ? 1.05 : -(0.025 + rain * 0.12))));
  if (state.hunger === 0) state.health = Math.max(0, state.health - step * 0.045);
  if (state.warmth === 0) state.health = Math.max(0, state.health - step * 0.035);
  return state;
}

export function feedSurvival(state, berries) {
  if (!Number.isFinite(berries) || berries < 1) return { eaten: false, berries: Math.max(0, berries || 0) };
  state.hunger = Math.min(100, state.hunger + 22);
  state.health = Math.min(100, state.health + 3);
  return { eaten: true, berries: berries - 1 };
}

export function stepJump(state, dt, floorY, jumpPressed = false) {
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
  if (jumpPressed && state.grounded) {
    state.velocity = 7;
    state.grounded = false;
  }
  state.velocity -= 19 * step;
  state.y += state.velocity * step;
  if (state.y <= floorY) {
    state.y = floorY;
    state.velocity = 0;
    state.grounded = true;
  } else state.grounded = false;
  return state;
}

export function clampMissionProgress(stage, clues) {
  return {
    stage: Number.isInteger(stage) ? Math.max(0, Math.min(4, stage)) : 0,
    clues: Number.isInteger(clues) ? Math.max(0, Math.min(3, clues)) : 0,
  };
}
