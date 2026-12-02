// Ember Ridge GP — entry point: wires track, physics, rivals, render, HUD,
// audio and input into one game loop. One job: run the game.
// Staged screenshots (?shot=...) freeze a posed frame and raise __shotReady.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  CARS,
  SEGMENT_LENGTH,
} from './config.js';
import { mulberry32 } from './random.js';
import { buildTrack, findSegment } from './track.js';
import { createRace, updateRace, startCountdown } from './physics.js';
import { createRivals, updateRivals } from './rivals.js';
import { render } from './render.js';
import { drawHud } from './hud.js';
import { createAudio } from './audio.js';
import { createInput, menuButtonAt } from './input.js';
import { getShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = getShotParams();
const random = mulberry32(params.seed);

const track = buildTrack(random);
let selectedCar = 0;
let rivals = createRivals(track, mulberry32(params.seed + 7));
const race = createRace(track, CARS[selectedCar]);
race.steerVisual = 0;
const audio = createAudio();

// Debug/test handle: lets a headless playtest read and steer the race.
window.__ember = {
  race,
  rivals: () => rivals,
  track,
  get selectedCar() {
    return selectedCar;
  },
};

let paused = false;
let lastLight = -1;
let fanfarePlayed = false;
let framesRendered = 0;
let time = 0;

const shotMode = applyShot(race, rivals, track, params.shot);

function resetRace() {
  race.car = CARS[selectedCar];
  rivals = createRivals(track, mulberry32(params.seed + 7));
  startCountdown(race);
  fanfarePlayed = false;
  lastLight = -1;
}

const input = createInput(canvas, {
  onEnter: () => {
    audio.ensure();
    if (race.state === 'menu') {
      audio.click();
      resetRace();
    }
  },
  onRestart: () => {
    if (race.state === 'racing' || race.state === 'finished' || race.state === 'countdown') {
      resetRace();
    }
  },
  onPause: () => {
    if (race.state === 'racing') paused = !paused;
  },
  onMute: () => {
    audio.ensure();
    audio.toggleMute();
  },
  onClick: (x, y) => {
    audio.ensure();
    if (race.state !== 'menu') return;
    const button = menuButtonAt(x, y);
    if (button === 'start') {
      audio.click();
      resetRace();
    } else if (button === 'carLeft') {
      selectedCar = (selectedCar + CARS.length - 1) % CARS.length;
      audio.click();
    } else if (button === 'carRight') {
      selectedCar = (selectedCar + 1) % CARS.length;
      audio.click();
    }
  },
});

// Menu arrow keys switch cars; handled here so input.js stays generic.
window.addEventListener('keydown', (e) => {
  if (race.state !== 'menu') return;
  if (e.code === 'ArrowLeft') {
    selectedCar = (selectedCar + CARS.length - 1) % CARS.length;
    audio.ensure();
    audio.click();
  }
  if (e.code === 'ArrowRight') {
    selectedCar = (selectedCar + 1) % CARS.length;
    audio.ensure();
    audio.click();
  }
});

function assignRivalsToSegments() {
  for (const seg of track.segments) seg.cars.length = 0;
  for (const r of rivals) {
    const seg = findSegment(track, r.z);
    seg.cars.push(r);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  time += dt;

  if (!shotMode && !paused) {
    // Smooth steering visual for the player car tilt.
    const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    race.steerVisual += (steer - race.steerVisual) * Math.min(1, dt * 8);

    if (race.state === 'countdown' && race.countdownLight !== lastLight) {
      lastLight = race.countdownLight;
      audio.countdownBeep(race.countdownLight === 0);
    }
    updateRace(race, track, rivals, input, dt);
    if (race.state === 'racing' || race.state === 'countdown') {
      updateRivals(rivals, track, race, dt, time);
    }
    if (race.state === 'finished' && !fanfarePlayed) {
      fanfarePlayed = true;
      audio.fanfare();
    }
    audio.updateEngine(race.speed / race.car.topSpeed, race.drifting, race.offroad);
  }

  assignRivalsToSegments();
  const shake = !shotMode && race.state === 'racing'
    ? race.offroad ? 7 : race.speed / race.car.topSpeed > 0.9 ? 3 : 0
    : 0;
  render(ctx, track, race, rivals, time, shake);
  drawHud(ctx, race, track, rivals, selectedCar, paused);

  framesRendered++;
  if (shotMode && framesRendered >= 3) {
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);
