// Ember Ridge GP — staged screenshot states: deterministic moments of a race
// (?shot=action|start|battle|finish) so the maker's screenshots are real
// renders of the game's own code, framed at its best. No composites, no edits.
// One job: read the query string and pose the race. main.js renders the frame
// and then raises window.__shotReady.
import { TOTAL_LAPS } from './config.js';
import { findSegment } from './track.js';
import { computePosition } from './physics.js';

export function getShotParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot') || null,
    seed: parseInt(q.get('seed') || '1', 10),
  };
}

// Find a segment index with a strong curve in a named sector, for the action shot.
function findCurveSegment(track, minCurve) {
  for (let i = 0; i < track.segments.length; i++) {
    if (Math.abs(track.segments[i].curve) >= minCurve) return i;
  }
  return Math.floor(track.segments.length / 3);
}

function placeRivalsAhead(race, rivals, track, playerZ, gaps) {
  rivals.forEach((r, i) => {
    r.z = (playerZ + gaps[i % gaps.length]) % track.trackLength;
    r.lap = race.lap;
    r.offset = [-0.5, 0.35, -0.1, 0.55, -0.35, 0.1, -0.6][i];
    r.speed = race.car.topSpeed * (0.82 + i * 0.01);
  });
}

export function applyShot(race, rivals, track, shot) {
  if (!shot) return false;
  const seg = findCurveSegment(track, 4);
  const curveZ = seg * 200;

  if (shot === 'start') {
    race.state = 'countdown';
    race.countdownT = 2.35;
    race.countdownLight = 2;
    race.playerZ = 0;
    race.playerX = 0;
    race.speed = 0;
    race.lap = 1;
    race.raceTime = 0;
    rivals.forEach((r, i) => {
      r.z = 900 + i * 450;
      r.lap = 1;
      r.speed = 0;
    });
    race.position = 8;
    return true;
  }

  if (shot === 'action') {
    race.state = 'racing';
    race.lap = 2;
    race.playerZ = curveZ;
    race.playerX = 0.25;
    race.speed = race.car.topSpeed * 0.88;
    race.raceTime = 41200;
    race.lapStart = 0;
    race.bestLap = 38100;
    // Three ahead, four behind: the player fights from 4th.
    placeRivalsAhead(race, rivals, track, curveZ, [800, 1500, 2300]);
    rivals.slice(3).forEach((r, i) => {
      r.z = curveZ - 700 - i * 700;
      r.lap = 2;
      r.offset = [-0.5, 0.4, -0.2, 0.55][i];
      r.speed = race.car.topSpeed * 0.84;
    });
    race.position = computePosition(race, track, rivals);
    return true;
  }

  if (shot === 'battle') {
    race.state = 'racing';
    race.lap = 3;
    race.playerZ = curveZ + 400;
    race.playerX = -0.3;
    race.speed = race.car.topSpeed * 0.95;
    race.raceTime = 88400;
    race.lapStart = 52300;
    race.bestLap = 37900;
    placeRivalsAhead(race, rivals, track, curveZ + 400, [1400, 2200, 3200, 4300, 5400, 6500, 7700]);
    rivals[0].offset = 0.05;
    race.slipstream = true;
    race.position = computePosition(race, track, rivals);
    return true;
  }

  if (shot === 'finish') {
    race.state = 'finished';
    race.lap = TOTAL_LAPS + 1;
    // Just past the gantry (segment 0): the line is behind, the road ahead is
    // open and the results panel tells the story.
    race.playerZ = 300;
    race.playerX = 0.1;
    race.speed = race.car.topSpeed * 0.6;
    race.raceTime = 124300;
    race.bestLap = 37900;
    race.lastLap = 37900;
    race.results = { position: 2, totalTime: 124300, bestLap: 37900 };
    race.position = 2;
    rivals.forEach((r, i) => {
      r.z = 1200 + i * 700;
      r.lap = TOTAL_LAPS + 1;
      r.offset = [-0.45, 0.3, -0.1, 0.5, -0.3, 0.15, -0.55][i];
      r.speed = race.car.topSpeed * 0.5;
    });
    return true;
  }

  return false;
}
