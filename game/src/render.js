// Ember Ridge GP — the pseudo-3D renderer: projects road segments, draws the
// sunset sky, roadside sprites, rival cars and the player car.
// One job: paint one frame from (track, race, rivals, time). No game logic.
import {
  CANVAS_WIDTH as WIDTH,
  CANVAS_HEIGHT as HEIGHT,
  SEGMENT_LENGTH,
  RUMBLE_LENGTH,
  LANES,
  ROAD_WIDTH,
  CAMERA_HEIGHT,
  CAMERA_DEPTH,
  DRAW_DISTANCE,
  FOG_DENSITY,
  COLORS,
} from './config.js';
import { findSegment } from './track.js';
import {
  carSprite,
  cactusSprite,
  rockSprite,
  mesaSprite,
  billboardSprite,
  gantrySprite,
} from './sprites.js';

const SPRITE_WORLD_WIDTH = {
  cactus: 520,
  rock: 950,
  mesa: 7500,
  billboard: 2800,
  gantry: 5600,
};

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / p.camera.z;
  p.screen.x = Math.round(WIDTH / 2 + p.screen.scale * p.camera.x * (WIDTH / 2));
  p.screen.y = Math.round(HEIGHT / 2 - p.screen.scale * p.camera.y * (HEIGHT / 2));
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * (WIDTH / 2));
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function exponentialFog(distance, density) {
  return 1 / Math.exp(distance * distance * density);
}

function drawSky(ctx, skyOffset, time) {
  const g = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.62);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT * 0.62);

  // Low sun with glow.
  const sunX = WIDTH * 0.72 - skyOffset * 60;
  const sunY = HEIGHT * 0.3;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, COLORS.sunGlow);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 220, 200, 0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + time * 12) % (WIDTH + 320)) - 160;
    const cy = 52 + i * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mesa silhouettes, parallaxed by the road's curve.
  ctx.fillStyle = COLORS.mesaFar;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT * 0.62);
  for (let x = -100; x <= WIDTH + 100; x += 90) {
    const h = 34 + 26 * Math.abs(Math.sin((x + skyOffset * 320) * 0.011));
    ctx.lineTo(x, HEIGHT * 0.62 - h);
  }
  ctx.lineTo(WIDTH, HEIGHT * 0.62);
  ctx.closePath();
  ctx.fill();
}

function renderSegment(ctx, segment) {
  const x1 = segment.p1.screen.x;
  const y1 = segment.p1.screen.y;
  const w1 = segment.p1.screen.w;
  const x2 = segment.p2.screen.x;
  const y2 = segment.p2.screen.y;
  const w2 = segment.p2.screen.w;
  const fog = segment.fog;
  const light = segment.color === 'light';

  // Desert floor.
  ctx.fillStyle = light ? COLORS.desertLight : COLORS.desertDark;
  ctx.fillRect(0, y2, WIDTH, y1 - y2);
  // Rumble strips.
  polygon(ctx, x1 - w1 * 1.22, y1, x1 + w1 * 1.22, y1, x2 + w2 * 1.22, y2, x2 - w2 * 1.22, y2,
    light ? COLORS.rumbleLight : COLORS.rumbleDark);
  // Road.
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2,
    light ? COLORS.roadLight : COLORS.roadDark);
  // Lane markers.
  if (light) {
    const lanew1 = (w1 * 2) / LANES;
    const lanew2 = (w2 * 2) / LANES;
    for (let lane = 1; lane < LANES; lane++) {
      const lx1 = x1 - w1 + lanew1 * lane;
      const lx2 = x2 - w2 + lanew2 * lane;
      polygon(ctx, lx1 - w1 * 0.015, y1, lx1 + w1 * 0.015, y1, lx2 + w2 * 0.015, y2, lx2 - w2 * 0.015, y2, COLORS.lane);
    }
  }
  // Fog wash over the segment.
  if (fog < 1) {
    ctx.fillStyle = COLORS.fog;
    ctx.globalAlpha = 1 - fog;
    ctx.fillRect(0, y2, WIDTH, y1 - y2);
    ctx.globalAlpha = 1;
  }
}

function renderSprite(ctx, image, scale, destX, destY, worldWidth, clipY) {
  const w = worldWidth * scale * (WIDTH / 2);
  const h = (w * image.height) / image.width;
  const x = destX - w / 2;
  const y = destY - h;
  if (clipY != null && y + h > clipY) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WIDTH, clipY);
    ctx.clip();
    ctx.drawImage(image, x, y, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(image, x, y, w, h);
  }
}

function spriteImageFor(sprite) {
  switch (sprite.type) {
    case 'cactus': return cactusSprite();
    case 'rock': return rockSprite();
    case 'mesa': return mesaSprite();
    case 'billboard': return billboardSprite(sprite.text || 'EMBER RIDGE');
    case 'gantry': return gantrySprite();
    default: return null;
  }
}

export function render(ctx, track, race, rivals, time, shake) {
  const playerZ = race.state === 'menu' ? race.menuZ : race.playerZ;
  const baseSegment = findSegment(track, playerZ);
  const basePercent = (playerZ % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(track, playerZ + 200);
  const playerPercent = ((playerZ + 200) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  const camX = race.playerX * ROAD_WIDTH;
  const camY = CAMERA_HEIGHT + playerY;

  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // Sky offset follows the road's accumulated curve for parallax.
  let skyOffset = 0;
  for (let n = 0; n < 40; n++) {
    skyOffset += track.segments[(baseSegment.index + n) % track.segments.length].curve * 0.002;
  }
  drawSky(ctx, skyOffset, time);

  // Project segments near -> far, draw far -> near.
  let maxY = HEIGHT;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const nSeg = track.segments.length;
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = track.segments[(baseSegment.index + n) % nSeg];
    const looped = segment.index < baseSegment.index;
    segment.fog = exponentialFog(n / DRAW_DISTANCE, FOG_DENSITY);
    segment.clip = maxY;
    const zoff = looped ? track.trackLength : 0;
    project(segment.p1, camX - x, camY, playerZ - zoff);
    project(segment.p2, camX - x - dx, camY, playerZ - zoff);
    x += dx;
    dx += segment.curve;
    if (
      segment.p1.camera.z <= CAMERA_DEPTH ||
      segment.p2.screen.y >= segment.p1.screen.y ||
      segment.p2.screen.y >= maxY
    ) {
      continue;
    }
    renderSegment(ctx, segment);
    maxY = segment.p1.screen.y;
  }

  // Sprites + rival cars, far -> near.
  for (let n = DRAW_DISTANCE - 1; n > 0; n--) {
    const segment = track.segments[(baseSegment.index + n) % nSeg];
    for (const sprite of segment.sprites) {
      const image = spriteImageFor(sprite);
      if (!image) continue;
      const scale = segment.p1.screen.scale;
      const destX = segment.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * (WIDTH / 2);
      const destY = segment.p1.screen.y;
      renderSprite(ctx, image, scale, destX, destY, SPRITE_WORLD_WIDTH[sprite.type], segment.clip);
    }
    for (const car of segment.cars) {
      const image = carSprite(car.style, car.body, car.trim || '#f4f1de');
      const scale = segment.p1.screen.scale;
      const destX = segment.p1.screen.x + scale * car.offset * ROAD_WIDTH * (WIDTH / 2);
      const destY = segment.p1.screen.y;
      renderSprite(ctx, image, scale, destX, destY, 820, segment.clip);
    }
  }

  // Player car: big, bottom centre, tilts with steering, bounces with speed.
  if (race.state !== 'menu') {
    const image = carSprite(race.car.style, race.car.body, race.car.trim);
    const speedPercent = race.speed / race.car.topSpeed;
    const bounce = Math.sin(time * 31) * 2.2 * speedPercent;
    const steerTilt = (race.steerVisual || 0) * 0.06;
    const w = 330;
    const h = (w * image.height) / image.width;
    const px = WIDTH / 2 - w / 2 + (race.steerVisual || 0) * 26;
    const py = HEIGHT - h - 26 + bounce;
    ctx.save();
    ctx.translate(px + w / 2, py + h / 2);
    ctx.rotate(steerTilt);
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.restore();

    // Speed lines at the screen edges when flat out.
    if (speedPercent > 0.78) {
      ctx.strokeStyle = `rgba(255, 240, 210, ${(speedPercent - 0.78) * 5})`;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const y = 120 + i * 86 + ((time * 900) % 86);
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(74, y + 26);
        ctx.moveTo(WIDTH - 14, y);
        ctx.lineTo(WIDTH - 74, y + 26);
        ctx.stroke();
      }
    }
    // Sparks on collision.
    if (race.sparks > 0) {
      ctx.fillStyle = `rgba(255, 200, 60, ${race.sparks})`;
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 60 * race.sparks;
        ctx.beginPath();
        ctx.arc(px + w / 2 + Math.cos(a) * r, py + h * 0.7 + Math.sin(a) * r, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}
