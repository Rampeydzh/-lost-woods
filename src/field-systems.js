export function normalizeJournalEntries(entries, limit = 40) {
  const max = Number.isInteger(limit) ? Math.max(1, Math.min(200, limit)) : 40;
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && typeof entry === 'object' &&
      typeof entry.text === 'string' && entry.text.trim().length > 0 &&
      typeof entry.category === 'string' && typeof entry.time === 'string')
    .map((entry) => ({
      time: entry.time.slice(0, 24),
      category: entry.category.slice(0, 32),
      text: entry.text.trim().slice(0, 180),
      x: Number.isFinite(entry.x) ? Math.round(entry.x) : null,
      z: Number.isFinite(entry.z) ? Math.round(entry.z) : null,
    }))
    .slice(-max);
}

export function addJournalEntry(entries, entry, limit = 40) {
  const current = normalizeJournalEntries(entries, limit);
  if (!entry || typeof entry.text !== 'string' || !entry.text.trim()) return current;
  const normalized = normalizeJournalEntries([{
    time: typeof entry.time === 'string' ? entry.time : '',
    category: typeof entry.category === 'string' ? entry.category : 'ЗАПИСЬ',
    text: entry.text,
    x: entry.x,
    z: entry.z,
  }], 1)[0];
  if (!normalized) return current;
  const max = Number.isInteger(limit) ? Math.max(1, Math.min(200, limit)) : 40;
  return [...current, normalized].slice(-max);
}

export function calculateCompassDirection(playerX, playerZ, yaw, target) {
  if (![playerX, playerZ, yaw, target?.x, target?.z].every(Number.isFinite)) return null;
  const dx = target.x - playerX;
  const dz = target.z - playerZ;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.001) return { distance: 0, angle: 0, cardinal: 'ЦЕЛЬ РЯДОМ' };
  // Camera forward at yaw=0 points along -Z; positive yaw turns towards -X.
  const bearing = Math.atan2(-dx, -dz);
  const relative = Math.atan2(Math.sin(bearing - yaw), Math.cos(bearing - yaw));
  const sectors = ['С', 'СЗ', 'З', 'ЮЗ', 'Ю', 'ЮВ', 'В', 'СВ'];
  const sector = ((Math.round(bearing / (Math.PI / 4)) % 8) + 8) % 8;
  return { distance, angle: -relative * 180 / Math.PI, cardinal: sectors[sector] };
}
