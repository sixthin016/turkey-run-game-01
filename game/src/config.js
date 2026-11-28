// Every tuning number and colour for Turkey Run in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, of the forest gate: reach it and the turkey escapes. */
export const ESCAPE_DISTANCE = 1200;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 76,
  /** World scroll speed while the turkey runs, pixels per second. */
  runSpeed: 300,
  /** Extra scroll speed while dashing. */
  dashBoost: 260,
  dashSeconds: 0.8,
  dashCost: 35,
  jumpVelocity: 1150,
  gravity: 2600,
  /** Metres of run that refill one dash point. */
  dashPerMetre: 0.35,
  /** Seconds the turkey stays hidden behind a hay bale. */
  hideSeconds: 1.6,
  invulnerableSeconds: 1.4,
};

export const LIVES = 3;

/** The flock: caged turkeys waiting to be freed. Each rescued turkey joins
 * the line behind the player. Followers are score AND shield: when the
 * farmer catches up he grabs the last follower instead of ending the run. */
export const FLOCK = {
  /** How many followers the line can hold. */
  max: 5,
  /** Flat points for freeing a caged turkey. */
  rescuePoints: 100,
  /** Extra distance-score multiplier per follower (0.25 = +25% each). */
  scorePerFollower: 0.25,
  /** Seconds between cage spawns (randomised in this range). v3 spawns
   * cages sooner and more often than v2, so the flock — the game's core
   * mechanic — forms inside the farmyard instead of halfway to the barn. */
  cageEveryMin: 4,
  cageEveryMax: 8,
  /** Gap, in pixels, the farmer falls back to after grabbing a follower. */
  grabBounce: 250,
  names: ['Giblet', 'Drumstick', 'Wattle', 'Gravy', 'Cranberry'],
};

export const FARMER = {
  /** Gap, in pixels, at which the farmer grabs the turkey. */
  catchGap: 26,
  /** Gap at which the farmer lunges and the screen warns RUN! */
  lungeGap: 130,
  /** How fast the gap closes while the turkey runs normally. */
  closePerSecond: 1,
  /** Extra closing speed while the turkey is slowed (mud, stumble). */
  slowClosePerSecond: 30,
  /** How fast the gap opens while the turkey dashes. */
  dashOpenPerSecond: 170,
  /** How fast the gap opens while the turkey hides. */
  hideOpenPerSecond: 90,
  /** Gap regained when the turkey is hit (the farmer pauses to laugh). */
  hitBounce: 70,
  startGap: 300,
  maxGap: 360,
};

/** Obstacles, by kind. width/height are the collision box in pixels. */
export const OBSTACLE = {
  fence: { width: 34, height: 64, jumpable: true },
  pumpkin: { width: 52, height: 52, jumpable: true, rolls: true },
  mud: { width: 150, height: 18, jumpable: false, slows: true },
  hay: { width: 96, height: 78, jumpable: true, hides: true },
  knife: { width: 34, height: 96, jumpable: true, falls: true },
  oven: { width: 130, height: 150, jumpable: true, flames: true },
};

export const PICKUP = {
  corn: { size: 30, points: 10 },
  feather: { size: 34, points: 50, dash: 40 },
  pie: { size: 34, points: 25 },
};

/** The three zones of the escape, in metres, each harder than the last.
 * v3 spawns denser than v2 (spawnEvery ~0.15s tighter per stage) so the
 * playfield reads as a busy chase, not an empty field — the autopilot's
 * jump trigger and the 460 px spawn guard still keep every jump fair. */
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 400,
    spawnEvery: 0.95,
    kinds: ['fence', 'mud', 'pumpkin', 'hay'],
    speedScale: 1,
    farmerClose: 1,
  },
  {
    name: 'THE BARN',
    from: 400,
    to: 800,
    spawnEvery: 0.8,
    kinds: ['fence', 'pumpkin', 'hay', 'mud', 'fence'],
    speedScale: 1.12,
    farmerClose: 2,
  },
  {
    name: 'THE KITCHEN',
    from: 800,
    to: 1200,
    spawnEvery: 0.68,
    kinds: ['oven', 'knife', 'fence', 'knife', 'hay', 'knife'],
    speedScale: 1.25,
    farmerClose: 4,
  },
];

export const PALETTE = {
  skyTop: '#2e1a4e',
  skyMid: '#b8452c',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  sunGlow: 'rgba(255, 217, 122, 0.35)',
  groundFarm: '#7a5230',
  groundBarn: '#5d3d24',
  groundKitchen: '#8a5a2e',
  grass: '#c98a2e',
  leaf: ['#d2691e', '#e8a33c', '#b8452c', '#7a9a3a'],
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3f24',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#b8452c', '#7a9a3a'],
  turkeyHead: '#5d8aa8',
  turkeyBeak: '#f2c94c',
  turkeyWattle: '#e5534b',
  farmerShirt: '#3a6ea5',
  farmerOveralls: '#2e4a6b',
  farmerSkin: '#e8b88a',
  farmerHat: '#c9a227',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#3a2a1a',
  ovenBody: '#4a4a55',
  ovenFire: ['#f2c94c', '#e8722a', '#d63c1e'],
  corn: '#f2c94c',
  feather: '#f5f0e1',
  panel: 'rgba(20, 12, 8, 0.72)',
  panelEdge: '#f2c94c',
  text: '#fff6e0',
  muted: '#d8c49a',
  danger: '#ff5a4e',
  good: '#8ad44a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
