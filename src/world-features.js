export const WORLD_DAY_MINUTES = 24 * 60;

export function clampWorldMinutes(value, fallback = 20 * 60 + 45) {
  return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

export function advanceWorldMinutes(totalMinutes, deltaSeconds, rate = 1) {
  const current = clampWorldMinutes(totalMinutes);
  const delta = Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
  const speed = Number.isFinite(rate) ? Math.max(0, rate) : 1;
  return current + delta * speed;
}

export function getDaylightFactor(totalMinutes) {
  const minutes = clampWorldMinutes(totalMinutes) % WORLD_DAY_MINUTES;
  const phase = minutes / WORLD_DAY_MINUTES * Math.PI * 2;
  const raw = Math.max(0, Math.sin(phase - Math.PI / 2));
  if (raw < 1e-10) return 0;
  return raw * raw * (3 - 2 * raw);
}

export function getWorldClockLabel(totalMinutes) {
  const total = clampWorldMinutes(totalMinutes);
  const day = Math.floor(total / WORLD_DAY_MINUTES) + 1;
  const minuteOfDay = Math.floor(total % WORLD_DAY_MINUTES);
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const minutes = String(minuteOfDay % 60).padStart(2, '0');
  return { day, time: hours + ':' + minutes };
}

export function nextMorningMinutes(totalMinutes, wakeHour = 6, wakeMinute = 30) {
  const total = clampWorldMinutes(totalMinutes);
  const hour = Number.isFinite(wakeHour) ? Math.max(0, Math.min(23, Math.floor(wakeHour))) : 6;
  const minute = Number.isFinite(wakeMinute) ? Math.max(0, Math.min(59, Math.floor(wakeMinute))) : 30;
  const target = Math.floor(total / WORLD_DAY_MINUTES) * WORLD_DAY_MINUTES + hour * 60 + minute;
  return target > total + 5 ? target : target + WORLD_DAY_MINUTES;
}

export function craftMedicalKit(herbs, kits) {
  const availableHerbs = Number.isFinite(herbs) ? Math.max(0, Math.floor(herbs)) : 0;
  const availableKits = Number.isFinite(kits) ? Math.max(0, Math.floor(kits)) : 0;
  if (availableHerbs < 3) return { crafted: false, herbs: availableHerbs, kits: availableKits };
  return { crafted: true, herbs: availableHerbs - 3, kits: availableKits + 1 };
}

export function useMedicalKit(health, kits, healing = 35) {
  const hp = Number.isFinite(health) ? Math.max(0, Math.min(100, health)) : 100;
  const available = Number.isFinite(kits) ? Math.max(0, Math.floor(kits)) : 0;
  const amount = Number.isFinite(healing) ? Math.max(0, healing) : 35;
  if (available < 1 || hp >= 100) return { used: false, health: hp, kits: available };
  return { used: true, health: Math.min(100, hp + amount), kits: available - 1 };
}

export function tickCampfireFuel(fuel, deltaSeconds) {
  const current = Number.isFinite(fuel) ? Math.max(0, fuel) : 0;
  const delta = Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
  return Math.max(0, current - delta);
}

export function refuelCampfireFuel(fuel, wood, amount = 150, cap = 360, cost = 2) {
  const currentFuel = Number.isFinite(fuel) ? Math.max(0, fuel) : 0;
  const availableWood = Number.isFinite(wood) ? Math.max(0, Math.floor(wood)) : 0;
  const requiredWood = Number.isFinite(cost) ? Math.max(1, Math.floor(cost)) : 2;
  if (availableWood < requiredWood || currentFuel >= cap) {
    return { added: false, fuel: currentFuel, wood: availableWood };
  }
  const extra = Number.isFinite(amount) ? Math.max(0, amount) : 150;
  const maximum = Number.isFinite(cap) ? Math.max(0, cap) : 360;
  return { added: true, fuel: Math.min(maximum, currentFuel + extra), wood: availableWood - requiredWood };
}

export function normalizeWaypoints(items, limit = 4) {
  const max = Number.isInteger(limit) ? Math.max(1, Math.min(12, limit)) : 4;
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item && Number.isFinite(item.x) && Number.isFinite(item.z))
    .map((item) => ({
      x: Math.round(item.x * 10) / 10,
      z: Math.round(item.z * 10) / 10,
      label: typeof item.label === 'string' ? item.label.slice(0, 24) : 'МЕТКА',
    })).slice(-max);
}

export function addWaypoint(items, point, limit = 4) {
  const current = normalizeWaypoints(items, limit);
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return current;
  const next = normalizeWaypoints([...current, point], limit);
  return next;
}

export function normalizeLandmarkIds(items, limit = 300) {
  if (!Array.isArray(items)) return [];
  const max = Number.isInteger(limit) ? Math.max(1, Math.min(600, limit)) : 300;
  return [...new Set(items.filter((id) => typeof id === 'string' && id.length > 0 && id.length <= 96))].slice(-max);
}
