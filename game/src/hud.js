// Ember Ridge GP — the HUD: menu, car select, countdown lights, race readouts,
// minimap and results. One job: draw interface on the canvas (never DOM), so
// every screenshot shows the game complete. Menu button rects are exported for
// input.js hit-testing.
import {
  CANVAS_WIDTH as WIDTH,
  CANVAS_HEIGHT as HEIGHT,
  TOTAL_LAPS,
  CARS,
  COLORS,
} from './config.js';
import { formatTime, kmh } from './physics.js';
import { sectorAt } from './track.js';

export const MENU_BUTTONS = {
  start: { x: WIDTH / 2 - 170, y: 566, w: 340, h: 64 },
  carLeft: { x: 214, y: 380, w: 52, h: 52 },
  carRight: { x: WIDTH - 266, y: 380, w: 52, h: 52 },
};

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold' : ''} ${size}px Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Minimap: the track loop, cached per track object.
let minimapCache = null;
function minimapPoints(track) {
  if (minimapCache && minimapCache.track === track) return minimapCache.points;
  const points = [];
  let x = 0;
  let dx = 0;
  for (const seg of track.segments) {
    points.push({ x, z: seg.index });
    x += dx;
    dx += seg.curve;
  }
  minimapCache = { track, points };
  return points;
}

function drawMinimap(ctx, track, race, rivals) {
  const bx = 24;
  const by = HEIGHT - 148;
  const bw = 190;
  const bh = 124;
  panel(ctx, bx, by, bw, bh);
  const points = minimapPoints(track);
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = track.segments.length;
  const px = (v) => bx + 12 + ((v - minX) / spanX) * (bw - 24);
  const pz = (v) => by + 10 + (v / spanZ) * (bh - 20);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(px(p.x), pz(p.z));
    else ctx.lineTo(px(p.x), pz(p.z));
  });
  ctx.closePath();
  ctx.stroke();
  const dot = (progress, color, r) => {
    const segIndex = Math.floor((progress % track.trackLength) / 200);
    const p = points[segIndex] || points[0];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px(p.x), pz(p.z), r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const r of rivals) dot((r.lap - 1) * track.trackLength + r.z, '#ff5d5d', 3.5);
  dot((race.lap - 1) * track.trackLength + race.playerZ, '#ffd60a', 5);
  text(ctx, 'MAP', bx + 10, by + 10, 11, COLORS.hudAccent, 'left');
}

function statBar(ctx, x, y, w, label, value) {
  text(ctx, label, x, y, 13, COLORS.hudText, 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 46, y - 6, w, 12);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillRect(x + 46, y - 6, w * Math.max(0.05, Math.min(1, value)), 12);
}

function drawMenu(ctx, selectedCar) {
  ctx.fillStyle = 'rgba(10, 6, 26, 0.45)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  text(ctx, 'EMBER RIDGE GP', WIDTH / 2, 108, 72, '#ffd60a', 'center');
  text(ctx, 'A SUNSET SPRINT ACROSS THE RED MESA', WIDTH / 2, 158, 20, COLORS.hudText, 'center');
  text(ctx, '3 LAPS  •  8 CARS  •  ONE RIDGE', WIDTH / 2, 188, 16, COLORS.hudAccent, 'center');

  // Car cards.
  const cardW = 268;
  const gap = 26;
  const totalW = cardW * 3 + gap * 2;
  const startX = (WIDTH - totalW) / 2;
  CARS.forEach((car, i) => {
    const x = startX + i * (cardW + gap);
    const y = 250;
    const selected = i === selectedCar;
    ctx.fillStyle = selected ? 'rgba(255, 214, 10, 0.22)' : COLORS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 190, 12);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd60a';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Car swatch.
    ctx.fillStyle = car.body;
    ctx.beginPath();
    ctx.roundRect(x + 24, y + 26, 60, 34, 8);
    ctx.fill();
    ctx.fillStyle = car.trim;
    ctx.fillRect(x + 30, y + 32, 48, 8);
    text(ctx, car.name, x + 100, y + 44, 22, COLORS.hudText, 'left');
    text(ctx, car.blurb, x + 24, y + 92, 14, COLORS.hudText, 'left', false);
    statBar(ctx, x + 24, y + 126, 180, 'SPD', car.topSpeed / 13200);
    statBar(ctx, x + 24, y + 152, 180, 'ACC', car.accel / 1.22);
    statBar(ctx, x + 24, y + 178, 180, 'GRP', car.grip / 1.18);
  });

  // Start button.
  const b = MENU_BUTTONS.start;
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'START RACE  ▶', WIDTH / 2, b.y + b.h / 2, 26, '#22223b', 'center');
  text(ctx, '← → choose car  •  ENTER to race  •  ↑ accelerate  •  ← → steer  •  ↓ brake', WIDTH / 2, 668, 15, COLORS.hudText, 'center', false);
  text(ctx, 'M mute  •  P pause  •  R restart', WIDTH / 2, 692, 13, COLORS.hudAccent, 'center', false);
}

function drawCountdown(ctx, race) {
  const cx = WIDTH / 2;
  const cy = 250;
  panel(ctx, cx - 210, cy - 70, 420, 140, 16);
  if (race.countdownLight > 0) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < race.countdownLight ? '#ff2e2e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(cx - 110 + i * 110, cy, 38, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    text(ctx, 'GO!', cx, cy, 72, COLORS.hudGood, 'center');
  }
  text(ctx, 'LAP 1/3  •  HOLD ↑ TO LAUNCH', cx, cy + 118, 16, COLORS.hudText, 'center', false);
}

function drawRaceHud(ctx, race, track, rivals) {
  // Top-left: lap + sector.
  panel(ctx, 24, 20, 250, 64);
  text(ctx, `LAP ${Math.min(race.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 40, 44, 26, COLORS.hudText, 'left');
  text(ctx, sectorAt(track, race.playerZ), 40, 68, 14, COLORS.hudAccent, 'left', false);

  // Top-centre: time + best lap.
  panel(ctx, WIDTH / 2 - 130, 20, 260, 64);
  text(ctx, formatTime(race.raceTime), WIDTH / 2, 44, 26, COLORS.hudText, 'center');
  text(ctx, `BEST ${formatTime(race.bestLap)}`, WIDTH / 2, 68, 14, COLORS.hudAccent, 'center', false);

  // Top-right: position.
  panel(ctx, WIDTH - 174, 20, 150, 64);
  const suffix = race.position === 1 ? 'st' : race.position === 2 ? 'nd' : race.position === 3 ? 'rd' : 'th';
  text(ctx, `${race.position}${suffix}`, WIDTH - 99, 44, 30, race.position <= 3 ? COLORS.hudGood : COLORS.hudText, 'center');
  text(ctx, `OF ${rivals.length + 1}`, WIDTH - 99, 68, 14, COLORS.hudAccent, 'center', false);

  // Bottom-right: speed.
  panel(ctx, WIDTH - 250, HEIGHT - 108, 226, 84);
  text(ctx, String(kmh(race.speed)), WIDTH - 132, HEIGHT - 74, 44, COLORS.hudText, 'center');
  text(ctx, 'km/h', WIDTH - 56, HEIGHT - 62, 14, COLORS.hudAccent, 'left', false);
  const speedPct = race.speed / race.car.topSpeed;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(WIDTH - 226, HEIGHT - 44, 178, 10);
  ctx.fillStyle = race.slipstream ? COLORS.hudGood : COLORS.hudAccent;
  ctx.fillRect(WIDTH - 226, HEIGHT - 44, 178 * speedPct, 10);

  drawMinimap(ctx, track, race, rivals);

  // Centre messages.
  if (race.messageT > 0 && race.message) {
    const alpha = Math.min(1, race.messageT);
    ctx.globalAlpha = alpha;
    text(ctx, race.message, WIDTH / 2, 170, 40, race.message === 'CLIPPED!' ? COLORS.hudBad : COLORS.hudGood, 'center');
    ctx.globalAlpha = 1;
  }
  if (race.slipstream) {
    text(ctx, 'SLIPSTREAM +', WIDTH / 2, 210, 20, COLORS.hudGood, 'center');
  }
  if (race.offroad && race.speed > 2000) {
    text(ctx, 'OFF TRACK — SLOWING', WIDTH / 2, 210, 20, COLORS.hudBad, 'center');
  }
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(10, 6, 26, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const r = race.results;
  panel(ctx, WIDTH / 2 - 300, 150, 600, 330, 18);
  text(ctx, 'FINISH!', WIDTH / 2, 205, 56, '#ffd60a', 'center');
  text(ctx, `YOU FINISHED ${ordinal(r.position).toUpperCase()}`, WIDTH / 2, 262, 30, r.position <= 3 ? COLORS.hudGood : COLORS.hudText, 'center');
  text(ctx, `TOTAL TIME   ${formatTime(r.totalTime)}`, WIDTH / 2, 322, 22, COLORS.hudText, 'center', false);
  text(ctx, `BEST LAP   ${formatTime(r.bestLap)}`, WIDTH / 2, 356, 22, COLORS.hudText, 'center', false);
  text(ctx, race.position === 1 ? 'RIDGE CHAMPION!' : race.position <= 3 ? 'PODIUM — WELL DRIVEN!' : 'THE RIDGE WILL WAIT. RACE AGAIN.',
    WIDTH / 2, 398, 18, COLORS.hudAccent, 'center', false);
  text(ctx, 'PRESS R TO RACE AGAIN', WIDTH / 2, 448, 18, COLORS.hudText, 'center');
}

export function drawHud(ctx, race, track, rivals, selectedCar, paused) {
  if (race.state === 'menu') {
    drawMenu(ctx, selectedCar);
    return;
  }
  if (race.state === 'countdown') {
    drawRaceHud(ctx, race, track, rivals);
    drawCountdown(ctx, race);
    return;
  }
  if (race.state === 'finished') {
    drawRaceHud(ctx, race, track, rivals);
    drawResults(ctx, race);
    return;
  }
  drawRaceHud(ctx, race, track, rivals);
  if (paused) {
    ctx.fillStyle = 'rgba(10, 6, 26, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text(ctx, 'PAUSED', WIDTH / 2, HEIGHT / 2 - 10, 56, COLORS.hudText, 'center');
    text(ctx, 'PRESS P TO RESUME', WIDTH / 2, HEIGHT / 2 + 46, 18, COLORS.hudAccent, 'center', false);
  }
}
