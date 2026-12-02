// Ember Ridge GP — the track: one closed loop built from sectors.
// One job: turn the sector plan into segments with curves, hills and roadside
// sprites. World x is accumulated at render time from `curve`, so segments only
// store curve + elevation here.
import {
  SEGMENT_LENGTH,
  RUMBLE_LENGTH,
  SECTORS,
} from './config.js';
import { easeIn, easeInOut, randomInt } from './random.js';

const BILLBOARDS = [
  'EMBER RIDGE',
  'SUNSET GP',
  'RIDGE COLA',
  'DUST DEVIL TYRES',
  'TURBO BURGER',
  'MESA MOTORS',
];

export function buildTrack(random) {
  const segments = [];
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { y: lastY, z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      color: Math.floor(n / RUMBLE_LENGTH) % 2 === 0 ? 'light' : 'dark',
      sector: '',
    });
    lastY = y;
  }

  function addRoad(enter, hold, leave, curve, hill, sectorName) {
    const startY = lastY;
    const endY = startY + hill * SEGMENT_LENGTH;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    }
    for (let n = 0; n < hold; n++) {
      addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n++) {
      addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
    }
    for (let i = segments.length - total; i < segments.length; i++) {
      segments[i].sector = sectorName;
    }
  }

  for (const s of SECTORS) {
    addRoad(s.enter, s.hold, s.leave, s.curve, s.hill, s.name);
  }

  // Start/finish gantry straddles the road at segment 0.
  segments[0].sprites.push({ type: 'gantry', offset: 0 });
  segments[2].sprites.push({ type: 'billboard', offset: -2.4, text: 'EMBER RIDGE GP' });

  // Roadside dressing, seeded so every load is identical.
  let billboard = 0;
  for (let n = 8; n < segments.length; n += randomInt(random, 12, 26)) {
    const side = random() < 0.5 ? -1 : 1;
    const roll = random();
    if (roll < 0.42) {
      segments[n].sprites.push({ type: 'cactus', offset: side * (1.6 + random() * 1.6) });
    } else if (roll < 0.72) {
      segments[n].sprites.push({ type: 'rock', offset: side * (1.5 + random() * 2.2) });
    } else if (roll < 0.86) {
      segments[n].sprites.push({ type: 'mesa', offset: side * (4 + random() * 4) });
    } else {
      segments[n].sprites.push({
        type: 'billboard',
        offset: side * 2.4,
        text: BILLBOARDS[billboard++ % BILLBOARDS.length],
      });
    }
    // A second object on the other side keeps the roadside busy.
    if (random() < 0.45) {
      const other = random() < 0.6 ? 'cactus' : 'rock';
      segments[n + 2].sprites.push({ type: other, offset: -side * (1.6 + random() * 2.0) });
    }
  }

  const trackLength = segments.length * SEGMENT_LENGTH;
  return { segments, trackLength };
}

export function findSegment(track, z) {
  const index = Math.floor(z / SEGMENT_LENGTH) % track.segments.length;
  return track.segments[(index + track.segments.length) % track.segments.length];
}

// Sector name at a given distance along the track.
export function sectorAt(track, z) {
  return findSegment(track, z).sector;
}
