// Ember Ridge GP — car physics and the race state machine.
// One job: move the player car, count laps, rank the field, decide the race.
// Rivals live in rivals.js; this module reads their progress for collisions
// and positions, and writes the shared race state.
import {
  ACCEL,
  BRAKING,
  DECEL,
  OFF_ROAD_DECEL,
  OFF_ROAD_LIMIT,
  CENTRIFUGAL,
  STEER_RATE,
  TOTAL_LAPS,
  KMH_PER_UNIT,
  COUNTDOWN_SECONDS,
} from './config.js';
import { findSegment } from './track.js';

export function formatTime(ms) {
  if (ms == null || !isFinite(ms)) return '--:--.--';
  const total = Math.max(0, ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const hundredths = Math.floor((total % 1000) / 10);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function kmh(speed) {
  return Math.round(speed * KMH_PER_UNIT);
}

export function createRace(track, carDef) {
  return {
    car: carDef,
    playerZ: 0,
    playerX: 0,
    speed: 0,
    lap: 1,
    position: 8,
    raceTime: 0,
    lapStart: 0,
    bestLap: null,
    lastLap: null,
    state: 'menu', // menu | countdown | racing | finished
    countdownT: COUNTDOWN_SECONDS + 0.6,
    countdownLight: 3,
    results: null,
    slipstream: false,
    offroad: false,
    drifting: false,
    sparks: 0,
    message: '',
    messageT: 0,
    menuZ: 0,
    finishedAt: 0,
  };
}

function progressOf(track, lap, z) {
  return (lap - 1) * track.trackLength + z;
}

export function computePosition(race, track, rivals) {
  const mine = progressOf(track, race.lap, race.playerZ);
  let ahead = 0;
  for (const r of rivals) {
    if (progressOf(track, r.lap, r.z) > mine) ahead++;
  }
  return ahead + 1;
}

function showMessage(race, text, seconds = 1.4) {
  race.message = text;
  race.messageT = seconds;
}

// One simulation step. `input` is {left, right, up, down} booleans.
export function updateRace(race, track, rivals, input, dt) {
  if (race.messageT > 0) race.messageT -= dt;
  if (race.sparks > 0) race.sparks -= dt * 4;

  if (race.state === 'menu') {
    // Attract mode: the road scrolls slowly behind the title screen.
    race.menuZ = (race.menuZ + 1600 * dt) % track.trackLength;
    return;
  }

  if (race.state === 'countdown') {
    race.countdownT -= dt;
    race.countdownLight = Math.max(0, Math.ceil(race.countdownT - 0.6));
    if (race.countdownT <= 0) {
      race.state = 'racing';
      race.raceTime = 0;
      race.lapStart = 0;
      showMessage(race, 'GO!', 1.0);
    }
    return;
  }

  if (race.state !== 'racing') return;

  race.raceTime += dt * 1000;
  const playerSegment = findSegment(track, race.playerZ + 200);
  const speedPercent = race.speed / race.car.topSpeed;
  const maxSpeed = race.car.topSpeed;

  // --- longitudinal ---
  if (input.up) {
    race.speed += ACCEL * race.car.accel * dt;
  } else {
    race.speed += DECEL * dt;
  }
  if (input.down) race.speed += BRAKING * dt;

  // --- slipstream: tucked behind a rival, the air does the work ---
  race.slipstream = false;
  for (const r of rivals) {
    const dz = (r.z - race.playerZ + track.trackLength) % track.trackLength;
    if (dz > 60 && dz < 1600 && Math.abs(r.offset - race.playerX) < 0.35) {
      race.slipstream = true;
      break;
    }
  }
  const slipBonus = race.slipstream ? 1.06 : 1;

  // --- steering + centrifugal push on curves ---
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const dx = dt * STEER_RATE * speedPercent * race.car.grip;
  race.playerX += steer * dx;
  race.playerX -= dx * speedPercent * playerSegment.curve * CENTRIFUGAL * (2 - race.car.grip * 0.5);
  race.drifting = Math.abs(steer) > 0 && speedPercent > 0.72 && Math.abs(playerSegment.curve) >= 3;

  // --- off-road ---
  race.offroad = Math.abs(race.playerX) > 1;
  if (race.offroad) {
    if (race.speed > OFF_ROAD_LIMIT) race.speed += OFF_ROAD_DECEL * dt;
    if (Math.abs(race.playerX) > 1.6) race.playerX = Math.sign(race.playerX) * 1.6;
  }

  // --- collisions with rivals ---
  for (const r of rivals) {
    const dz = (r.z - race.playerZ + track.trackLength) % track.trackLength;
    if (dz < 130 && Math.abs(r.offset - race.playerX) < 0.34) {
      race.speed = Math.min(race.speed, r.speed * 0.92);
      race.playerX += race.playerX < r.offset ? -0.28 : 0.28;
      race.sparks = 1;
      showMessage(race, 'CLIPPED!', 0.9);
      r.speed *= 0.97;
    }
  }

  // --- clamp + advance ---
  race.speed = Math.max(0, Math.min(race.speed, maxSpeed * slipBonus));
  if (race.drifting) race.speed -= maxSpeed * 0.04 * dt;
  race.playerZ += race.speed * dt;

  // --- lap counting ---
  if (race.playerZ >= track.trackLength) {
    race.playerZ -= track.trackLength;
    const lapTime = race.raceTime - race.lapStart;
    race.lastLap = lapTime;
    if (race.bestLap == null || lapTime < race.bestLap) race.bestLap = lapTime;
    race.lapStart = race.raceTime;
    race.lap++;
    if (race.lap > TOTAL_LAPS) {
      race.state = 'finished';
      race.finishedAt = race.raceTime;
      race.position = computePosition(race, track, rivals);
      race.results = {
        position: race.position,
        totalTime: race.raceTime,
        bestLap: race.bestLap,
      };
      return;
    }
    showMessage(race, race.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${race.lap}/${TOTAL_LAPS}`, 1.6);
  }

  race.position = computePosition(race, track, rivals);
}

export function startCountdown(race) {
  race.state = 'countdown';
  race.countdownT = COUNTDOWN_SECONDS + 0.6;
  race.countdownLight = 3;
  race.raceTime = 0;
  race.lapStart = 0;
  race.bestLap = null;
  race.lastLap = null;
  race.lap = 1;
  race.playerZ = 0;
  race.playerX = 0;
  race.speed = 0;
  race.results = null;
}
