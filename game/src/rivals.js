// Ember Ridge GP — rival drivers: seven AI cars with pace, cornering and
// rubber-banding, so the field stays close for a whole race (criterion 2).
// One job: create the grid and move the rivals. Rendering reads their z/offset.
import { RIVALS, ACCEL } from './config.js';
import { findSegment } from './track.js';

export function createRivals(track, random) {
  return RIVALS.map((def, i) => ({
    name: def.name,
    body: def.body,
    style: def.style,
    pace: def.pace,
    // Staggered grid ahead of the player: the player starts 8th.
    z: 500 + i * 300,
    offset: [-0.55, 0.55, 0, -0.3, 0.3, -0.6, 0.6][i],
    baseOffset: [-0.55, 0.55, 0, -0.3, 0.3, -0.6, 0.6][i],
    speed: 0,
    lap: 1,
    phase: random() * Math.PI * 2,
    wobble: 0.35 + random() * 0.3,
  }));
}

function curveAheadFactor(track, z) {
  let worst = 0;
  for (let i = 0; i < 12; i++) {
    const seg = findSegment(track, z + i * 200);
    worst = Math.max(worst, Math.abs(seg.curve));
  }
  if (worst >= 5) return 0.52;
  if (worst >= 4) return 0.62;
  if (worst >= 3) return 0.74;
  if (worst >= 2) return 0.86;
  return 1;
}

export function updateRivals(rivals, track, race, dt, time) {
  const playerMax = race.car.topSpeed;
  const playerProgress = (race.lap - 1) * track.trackLength + race.playerZ;

  for (const r of rivals) {
    const seg = findSegment(track, r.z);
    const corner = curveAheadFactor(track, r.z);
    let target = r.pace * playerMax * corner;

    // Rubber-band: a rival far ahead eases off, one far behind pushes on,
    // so the field stays close for the whole race.
    const myProgress = (r.lap - 1) * track.trackLength + r.z;
    const diff = playerProgress - myProgress;
    if (diff > 9000) target *= 1.07;
    else if (diff < -9000) target *= 0.93;

    if (r.speed < target) r.speed += ACCEL * 0.85 * dt;
    else r.speed += ACCEL * 1.6 * dt * -0.6;
    r.speed = Math.max(0, Math.min(r.speed, playerMax * 1.05));

    // Lateral drift: follow the road, wobble a little, lean into curves.
    const targetOffset = Math.max(
      -0.9,
      Math.min(
        0.9,
        r.baseOffset + Math.sin(time * r.wobble + r.phase) * 0.22 - seg.curve * 0.05,
      ),
    );
    r.offset += (targetOffset - r.offset) * Math.min(1, dt * 1.4);

    r.z += r.speed * dt;
    if (r.z >= track.trackLength) {
      r.z -= track.trackLength;
      r.lap++;
    }
  }
}
