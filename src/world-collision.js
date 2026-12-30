// 2D capsule approximation for a standing player against axis-aligned world colliders.
const EPSILON = 1e-8;

export function circleOverlapsAabb(x, z, radius, collider) {
  const nearestX = Math.max(collider.minX, Math.min(collider.maxX, x));
  const nearestZ = Math.max(collider.minZ, Math.min(collider.maxZ, z));
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius - EPSILON;
}

export function resolveCircleOverlaps(x, z, radius, colliders) {
  let px = x;
  let pz = z;

  // A few passes handle adjacent/overlapping collider corners deterministically.
  for (let pass = 0; pass < 4; pass += 1) {
    let changed = false;
    for (const collider of colliders) {
      if (!circleOverlapsAabb(px, pz, radius, collider)) continue;

      const nearestX = Math.max(collider.minX, Math.min(collider.maxX, px));
      const nearestZ = Math.max(collider.minZ, Math.min(collider.maxZ, pz));
      let dx = px - nearestX;
      let dz = pz - nearestZ;
      let distance = Math.hypot(dx, dz);

      if (distance > EPSILON) {
        const push = radius - distance + EPSILON;
        px += (dx / distance) * push;
        pz += (dz / distance) * push;
      } else {
        const exits = [
          { distance: px - collider.minX, axis: 'x', value: collider.minX - radius - EPSILON },
          { distance: collider.maxX - px, axis: 'x', value: collider.maxX + radius + EPSILON },
          { distance: pz - collider.minZ, axis: 'z', value: collider.minZ - radius - EPSILON },
          { distance: collider.maxZ - pz, axis: 'z', value: collider.maxZ + radius + EPSILON },
        ].sort((a, b) => a.distance - b.distance);
        if (exits[0].axis === 'x') px = exits[0].value;
        else pz = exits[0].value;
      }
      changed = true;
    }
    if (!changed) break;
  }

  return { x: px, z: pz };
}

export function moveCircleAgainstAabbs(x, z, dx, dz, radius, colliders) {
  let position = resolveCircleOverlaps(x, z, radius, colliders);
  const distance = Math.hypot(dx, dz);
  const maxStep = Math.max(radius * 0.45, 0.05);
  const steps = Math.max(1, Math.ceil(distance / maxStep));
  const stepX = dx / steps;
  const stepZ = dz / steps;

  for (let step = 0; step < steps; step += 1) {
    const nextX = position.x + stepX;
    if (!colliders.some((collider) => circleOverlapsAabb(nextX, position.z, radius, collider))) {
      position.x = nextX;
    }

    const nextZ = position.z + stepZ;
    if (!colliders.some((collider) => circleOverlapsAabb(position.x, nextZ, radius, collider))) {
      position.z = nextZ;
    }
  }

  return position;
}
