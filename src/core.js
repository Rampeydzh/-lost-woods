export const DAY_MINUTES = 1440;
export const clamp = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
export const distance2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createPlayerState(saved = {}) {
  return {
    x: clamp(saved.x ?? 0, -220, 220), z: clamp(saved.z ?? 0, -220, 220),
    yaw: Number.isFinite(saved.yaw) ? saved.yaw : 0,
    health: clamp(saved.health ?? 100, 0, 100), stamina: clamp(saved.stamina ?? 100, 0, 100),
    warmth: clamp(saved.warmth ?? 100, 0, 100), hunger: clamp(saved.hunger ?? 100, 0, 100),
    battery: clamp(saved.battery ?? 100, 0, 100),
    wood: clamp(Math.floor(saved.wood ?? 0), 0, 999), herbs: clamp(Math.floor(saved.herbs ?? 0), 0, 999),
    berries: clamp(Math.floor(saved.berries ?? 0), 0, 999), medkits: clamp(Math.floor(saved.medkits ?? 0), 0, 99),
    questBits: clamp(Math.floor(saved.questBits ?? 0), 0, 7),
    discovered: Array.isArray(saved.discovered) ? [...new Set(saved.discovered.filter(v => typeof v === 'string'))].slice(0, 80) : [],
    journal: Array.isArray(saved.journal) ? saved.journal.filter(v => v && typeof v.text === 'string').slice(-60) : [],
    worldMinutes: clamp(saved.worldMinutes ?? (21 * 60 + 40), 0, 1e9),
    flashlightOn: saved.flashlightOn !== false, crouched: false,
  };
}
export function tickSurvival(state, dt, input = {}, environment = {}) {
  const step = clamp(dt, 0, .05), rain = clamp(environment.rain ?? 0, 0, 1);
  const sheltered = environment.sheltered === true, nearFire = environment.nearFire === true;
  state.hunger = clamp(state.hunger - step * (.008 + (input.sprinting ? .006 : 0)), 0, 100);
  state.stamina = clamp(state.stamina + step * (input.sprinting ? -17 : input.moving ? 5 : 12), 0, 100);
  state.warmth = clamp(state.warmth + (sheltered || nearFire ? 1.8 : -(.018 + rain * .13)) * step, 0, 100);
  if (state.hunger <= 0) state.health = clamp(state.health - step * .055, 0, 100);
  if (state.warmth <= 0) state.health = clamp(state.health - step * .04, 0, 100);
  if (input.flashlightOn && state.battery > 0) state.battery = clamp(state.battery - step * .055, 0, 100);
  if (!input.flashlightOn && (sheltered || nearFire)) state.battery = clamp(state.battery + step * .45, 0, 100);
  return state;
}
export function movementVector(input, yaw) {
  const forward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const side = (input.right ? 1 : 0) - (input.left ? 1 : 0), length = Math.hypot(forward, side);
  if (length < 1e-6) return { x: 0, z: 0 };
  const f = forward / length, s = side / length, sin = Math.sin(yaw), cos = Math.cos(yaw);
  return { x: -sin * f + cos * s, z: -cos * f - sin * s };
}
export function getDaylight(minutes) {
  const phase = (((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES) / DAY_MINUTES * Math.PI * 2;
  const sun = Math.max(0, Math.sin(phase - Math.PI / 2));
  return sun < 1e-10 ? 0 : sun * sun * (3 - 2 * sun);
}
export function getClock(minutes) {
  const total = Math.max(0, Math.floor(Number.isFinite(minutes) ? minutes : 0)), day = Math.floor(total / DAY_MINUTES) + 1, min = total % DAY_MINUTES;
  const hours = String(Math.floor(min / 60)).padStart(2, '0'), mins = String(min % 60).padStart(2, '0');
  return { day, hours, minutes: mins, label: hours + ':' + mins };
}
export function nextDawn(minutes, hour = 6, minute = 15) {
  const current = Math.max(0, Number.isFinite(minutes) ? minutes : 0);
  const offset = clamp(Math.floor(hour), 0, 23) * 60 + clamp(Math.floor(minute), 0, 59);
  const base = Math.floor(current / DAY_MINUTES) * DAY_MINUTES + offset;
  return base > current + 5 ? base : base + DAY_MINUTES;
}
export function craftMedkit(state) {
  if (state.herbs < 3) return false;
  state.herbs -= 3; state.medkits += 1; return true;
}
export function useMedkit(state) {
  if (state.medkits < 1 || state.health >= 100) return false;
  state.medkits -= 1; state.health = clamp(state.health + 42, 0, 100); return true;
}
export function addJournal(state, text, category = 'РАЗВЕДКА', time = '') {
  if (!text || typeof text !== 'string') return state;
  state.journal.push({ text: text.slice(0, 220), category: String(category).slice(0, 28), time });
  if (state.journal.length > 60) state.journal.splice(0, state.journal.length - 60);
  return state;
}
export function saveSnapshot(state) {
  const safe = createPlayerState(state);
  return { version: 2, x: safe.x, z: safe.z, yaw: safe.yaw, health: safe.health, stamina: safe.stamina, warmth: safe.warmth, hunger: safe.hunger, battery: safe.battery, wood: safe.wood, herbs: safe.herbs, berries: safe.berries, medkits: safe.medkits, questBits: safe.questBits, discovered: safe.discovered, journal: safe.journal, worldMinutes: safe.worldMinutes, flashlightOn: safe.flashlightOn };
}
export function applyQuestBit(state, bit) {
  const mask = 1 << clamp(Math.floor(bit), 0, 2), before = state.questBits;
  state.questBits |= mask; return state.questBits !== before;
}
export function questProgress(state) {
  return [0, 1, 2].filter(bit => (state.questBits & (1 << bit)) !== 0).length;
}
