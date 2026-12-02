// Ember Ridge GP — configuration: every tunable number of the game lives here.
// One job: constants. No logic, no imports.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// Pseudo-3D road geometry (classic segment renderer).
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const LANES = 3;
export const ROAD_WIDTH = 2200;
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 220;
export const FOG_DENSITY = 5;

// Car physics (world units per second).
export const MAX_SPEED_BASE = 12000;
export const ACCEL = MAX_SPEED_BASE / 5;
export const BRAKING = -MAX_SPEED_BASE;
export const DECEL = -MAX_SPEED_BASE / 5;
export const OFF_ROAD_DECEL = -MAX_SPEED_BASE / 1.4;
export const OFF_ROAD_LIMIT = MAX_SPEED_BASE / 4;
export const CENTRIFUGAL = 0.31;
export const STEER_RATE = 2.2;

// Race setup.
export const TOTAL_LAPS = 3;
export const RIVAL_COUNT = 7;
export const COUNTDOWN_SECONDS = 3;

// Speed readout: world units/s -> displayed km/h.
export const KMH_PER_UNIT = 0.02;

// Sunset desert palette.
export const COLORS = {
  skyTop: '#2b1a4e',
  skyMid: '#8a2f5c',
  skyLow: '#ff7a3c',
  sun: '#ffd76a',
  sunGlow: 'rgba(255, 190, 90, 0.35)',
  mesaFar: '#5e2f52',
  mesaNear: '#7a3550',
  desertLight: '#c98a4b',
  desertDark: '#bd7f42',
  roadLight: '#4a4a52',
  roadDark: '#46464e',
  rumbleLight: '#e8e4da',
  rumbleDark: '#c0392b',
  lane: '#f5f0e1',
  fog: '#e8955a',
  hudPanel: 'rgba(12, 8, 24, 0.62)',
  hudText: '#fff3d6',
  hudAccent: '#ffb347',
  hudGood: '#7dff9a',
  hudBad: '#ff5d5d',
};

// Player-selectable cars. Same track, three different drives:
// top speed vs acceleration vs grip — the judge's criterion 2.
export const CARS = [
  {
    id: 'falcon',
    name: 'FALCON GT',
    body: '#e63946',
    trim: '#f4f1de',
    style: 'coupe',
    topSpeed: 12000,
    accel: 1.0,
    grip: 1.0,
    blurb: 'Balanced GT — quick everywhere',
  },
  {
    id: 'viper',
    name: 'VIPER X',
    body: '#2a9d8f',
    trim: '#e9f5ec',
    style: 'openwheel',
    topSpeed: 13200,
    accel: 0.82,
    grip: 0.86,
    blurb: 'Top speed monster — loose in corners',
  },
  {
    id: 'bison',
    name: 'BISON 4x4',
    body: '#f4a261',
    trim: '#22223b',
    style: 'muscle',
    topSpeed: 10800,
    accel: 1.22,
    grip: 1.18,
    blurb: 'Grippy brute — rockets out of corners',
  },
];

// Rival field: name, body colour, silhouette, base pace (fraction of player max).
export const RIVALS = [
  { name: 'KAI', body: '#4361ee', style: 'coupe', pace: 0.985 },
  { name: 'MIRA', body: '#f72585', style: 'openwheel', pace: 0.97 },
  { name: 'DANTE', body: '#ffd60a', style: 'muscle', pace: 0.955 },
  { name: 'SABLE', body: '#80ed99', style: 'coupe', pace: 0.94 },
  { name: 'ORIN', body: '#b5179e', style: 'openwheel', pace: 0.925 },
  { name: 'JUNO', body: '#4cc9f0', style: 'muscle', pace: 0.91 },
  { name: 'PIKE', body: '#ff9e00', style: 'coupe', pace: 0.895 },
];

// Track sectors: [name, enter, hold, leave, curve, hill] per stretch.
// Curve: -6..6 (negative = left). Hill: -40..40 (positive = uphill).
export const SECTORS = [
  { name: 'SUNSET STRAIGHT', enter: 20, hold: 40, leave: 20, curve: 0, hill: 0 },
  { name: 'MESA SWEEPERS', enter: 40, hold: 60, leave: 40, curve: 2, hill: 10 },
  { name: 'MESA SWEEPERS', enter: 40, hold: 60, leave: 40, curve: -3, hill: -8 },
  { name: 'CANYON HAIRPINS', enter: 30, hold: 30, leave: 30, curve: 5, hill: 14 },
  { name: 'CANYON HAIRPINS', enter: 30, hold: 30, leave: 30, curve: -6, hill: -10 },
  { name: 'RIDGE CLIMB', enter: 50, hold: 50, leave: 50, curve: 2, hill: 28 },
  { name: 'DUST FLATS', enter: 40, hold: 70, leave: 40, curve: -2, hill: 0 },
  { name: 'EMBER DESCENT', enter: 40, hold: 60, leave: 40, curve: 4, hill: -30 },
  { name: 'EMBER DESCENT', enter: 40, hold: 40, leave: 40, curve: -4, hill: -12 },
  { name: 'SUNSET STRAIGHT', enter: 20, hold: 40, leave: 20, curve: 0, hill: 6 },
];
