// Ember Ridge GP — procedural sprites: every image in the game is drawn here
// on offscreen canvases at load. No image files, no network, all original art.
// One job: build sprite canvases (cars, roadside props, gantry) and draw them.
import { COLORS } from './config.js';

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// ---- cars (rear view, the camera chases them) ----

function drawCarBody(ctx, w, h, body, trim, style) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, body);
  g.addColorStop(1, shade(body, -38));
  ctx.fillStyle = g;

  if (style === 'openwheel') {
    // Narrow central body, huge rear wing, exposed rear wheels.
    ctx.fillStyle = '#101018';
    ctx.fillRect(w * 0.06, h * 0.62, w * 0.16, h * 0.3);
    ctx.fillRect(w * 0.78, h * 0.62, w * 0.16, h * 0.3);
    ctx.fillStyle = g;
    roundRect(ctx, w * 0.26, h * 0.34, w * 0.48, h * 0.5, 8);
    ctx.fill();
    // Rear wing on struts.
    ctx.fillStyle = trim;
    ctx.fillRect(w * 0.22, h * 0.22, w * 0.56, h * 0.09);
    ctx.fillStyle = body;
    ctx.fillRect(w * 0.22, h * 0.18, w * 0.56, h * 0.06);
    ctx.fillStyle = '#0e1420';
    roundRect(ctx, w * 0.34, h * 0.4, w * 0.32, h * 0.16, 4);
    ctx.fill();
  } else if (style === 'muscle') {
    // Boxy wide stance, chrome bumper, hood scoop.
    roundRect(ctx, w * 0.08, h * 0.34, w * 0.84, h * 0.5, 10);
    ctx.fill();
    ctx.fillStyle = shade(body, -25);
    roundRect(ctx, w * 0.2, h * 0.18, w * 0.6, h * 0.24, 8);
    ctx.fill();
    ctx.fillStyle = '#0e1420';
    roundRect(ctx, w * 0.26, h * 0.22, w * 0.48, h * 0.16, 5);
    ctx.fill();
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(w * 0.08, h * 0.78, w * 0.84, h * 0.07);
  } else {
    // Coupe: low wide GT with spoiler and sloped rear glass.
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.82);
    ctx.lineTo(w * 0.12, h * 0.48);
    ctx.quadraticCurveTo(w * 0.16, h * 0.3, w * 0.32, h * 0.26);
    ctx.lineTo(w * 0.68, h * 0.26);
    ctx.quadraticCurveTo(w * 0.84, h * 0.3, w * 0.88, h * 0.48);
    ctx.lineTo(w * 0.9, h * 0.82);
    ctx.closePath();
    ctx.fill();
    // Rear glass.
    ctx.fillStyle = '#0e1420';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.32);
    ctx.lineTo(w * 0.7, h * 0.32);
    ctx.lineTo(w * 0.76, h * 0.46);
    ctx.lineTo(w * 0.24, h * 0.46);
    ctx.closePath();
    ctx.fill();
    // Spoiler.
    ctx.fillStyle = trim;
    ctx.fillRect(w * 0.08, h * 0.3, w * 0.84, h * 0.05);
    ctx.fillStyle = body;
    ctx.fillRect(w * 0.14, h * 0.35, w * 0.04, h * 0.08);
    ctx.fillRect(w * 0.82, h * 0.35, w * 0.04, h * 0.08);
  }

  // Shared: tail lights, exhausts, wheels, shadow.
  ctx.fillStyle = '#ff2e2e';
  ctx.fillRect(w * 0.12, h * 0.6, w * 0.2, h * 0.07);
  ctx.fillRect(w * 0.68, h * 0.6, w * 0.2, h * 0.07);
  ctx.fillStyle = '#ff9d9d';
  ctx.fillRect(w * 0.12, h * 0.6, w * 0.2, h * 0.02);
  ctx.fillRect(w * 0.68, h * 0.6, w * 0.2, h * 0.02);
  ctx.fillStyle = '#222';
  ctx.fillRect(w * 0.4, h * 0.82, w * 0.06, h * 0.05);
  ctx.fillRect(w * 0.54, h * 0.82, w * 0.06, h * 0.05);
  ctx.fillStyle = '#0c0c12';
  ctx.fillRect(w * 0.1, h * 0.78, w * 0.12, h * 0.16);
  ctx.fillRect(w * 0.78, h * 0.78, w * 0.12, h * 0.16);
}

export function carSprite(style, body, trim) {
  const key = `car:${style}:${body}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(220, 130);
  const ctx = c.getContext('2d');
  // Soft ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(110, 122, 96, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  drawCarBody(ctx, 220, 130, body, trim, style);
  cache.set(key, c);
  return c;
}

// ---- roadside props ----

export function cactusSprite() {
  if (cache.has('cactus')) return cache.get('cactus');
  const c = makeCanvas(90, 170);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f7d44';
  roundRect(ctx, 34, 20, 22, 140, 10);
  ctx.fill();
  roundRect(ctx, 8, 70, 14, 50, 7);
  ctx.fill();
  roundRect(ctx, 68, 50, 14, 60, 7);
  ctx.fill();
  ctx.fillStyle = '#57a05c';
  roundRect(ctx, 38, 26, 6, 128, 3);
  ctx.fill();
  ctx.fillStyle = '#2c5a30';
  ctx.fillRect(34, 150, 22, 10);
  cache.set('cactus', c);
  return c;
}

export function rockSprite() {
  if (cache.has('rock')) return cache.get('rock');
  const c = makeCanvas(140, 90);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8d5a3b';
  ctx.beginPath();
  ctx.moveTo(8, 82);
  ctx.lineTo(30, 30);
  ctx.lineTo(70, 12);
  ctx.lineTo(112, 34);
  ctx.lineTo(134, 82);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a96f4b';
  ctx.beginPath();
  ctx.moveTo(30, 30);
  ctx.lineTo(70, 12);
  ctx.lineTo(92, 40);
  ctx.lineTo(52, 58);
  ctx.closePath();
  ctx.fill();
  cache.set('rock', c);
  return c;
}

export function mesaSprite() {
  if (cache.has('mesa')) return cache.get('mesa');
  const c = makeCanvas(420, 220);
  const ctx = c.getContext('2d');
  ctx.fillStyle = COLORS.mesaNear;
  ctx.beginPath();
  ctx.moveTo(0, 220);
  ctx.lineTo(20, 120);
  ctx.lineTo(70, 70);
  ctx.lineTo(150, 60);
  ctx.lineTo(210, 90);
  ctx.lineTo(260, 55);
  ctx.lineTo(350, 70);
  ctx.lineTo(400, 130);
  ctx.lineTo(420, 220);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 150, 80, 0.35)';
  ctx.beginPath();
  ctx.moveTo(70, 70);
  ctx.lineTo(150, 60);
  ctx.lineTo(150, 90);
  ctx.lineTo(70, 100);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.moveTo(210, 90);
  ctx.lineTo(260, 55);
  ctx.lineTo(300, 90);
  ctx.lineTo(260, 110);
  ctx.closePath();
  ctx.fill();
  cache.set('mesa', c);
  return c;
}

export function billboardSprite(text) {
  const key = `board:${text}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(360, 150);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(150, 110, 14, 40);
  ctx.fillRect(196, 110, 14, 40);
  ctx.fillStyle = '#f4ead8';
  roundRect(ctx, 6, 6, 348, 108, 8);
  ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 340, 100);
  ctx.fillStyle = '#22223b';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 180, 60, 320);
  cache.set(key, c);
  return c;
}

export function gantrySprite() {
  if (cache.has('gantry')) return cache.get('gantry');
  const c = makeCanvas(1000, 150);
  const ctx = c.getContext('2d');
  // Two posts + checkered beam.
  ctx.fillStyle = '#22223b';
  ctx.fillRect(10, 20, 26, 130);
  ctx.fillRect(964, 20, 26, 130);
  const sq = 25;
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#111' : '#f5f0e1';
    ctx.fillRect(36 + i * sq, 20, sq, 50);
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f5f0e1' : '#111';
    ctx.fillRect(36 + i * sq, 70, sq, 12);
  }
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 500, 118);
  cache.set('gantry', c);
  return c;
}

// ---- helpers ----

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}
