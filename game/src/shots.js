// The screenshot scenes behind ?shot=title|farm|kitchen|escaped. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (jump when an obstacle is close and the turkey is on the
// ground, duck behind hay when the farmer is near, dash when he lunges), so the
// frame is what a real game looks like and the same seed always gives the same
// frame. The scenes run in the same step loop as the live game.

import { STEP, FIELD, ESCAPE_DISTANCE, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED } from './render.js';

const SAMPLE = STEP;
/** How far ahead, in pixels, the autopilot looks for an obstacle to jump. */
const LOOK_AHEAD = 260;

function nextObstacle(world) {
  let best = null;
  for (const o of world.obstacles) {
    if (o.kind === 'mud' || o.kind === 'hay') continue;
    // A falling knife is not jumped yet: wait until it sticks in the ground.
    if (o.kind === 'knife' && !o.landed) continue;
    if (o.x + o.width < world.turkey.x) continue;
    if (best === null || o.x < best.x) best = o;
  }
  return best;
}

function nextHay(world) {
  let best = null;
  for (const o of world.obstacles) {
    if (o.kind !== 'hay') continue;
    if (o.x + o.width < world.turkey.x) continue;
    if (best === null || o.x < best.x) best = o;
  }
  return best;
}

/** One autopilot decision for this step: {jump, duck, dash}. */
export function autopilot(world) {
  const turkey = world.turkey;
  const farmer = world.farmer;
  const controls = { jump: false, duck: false, dash: false };
  const obstacle = nextObstacle(world);
  if (obstacle && turkey.onGround) {
    const distance = obstacle.x - (turkey.x + turkey.width);
    // Judge by the full running speed, not the mud-slowed one: the turkey
    // leaves the mud at full speed, and a trigger set in the mud is too late.
    const speed = TURKEY.runSpeed * world.speedScale + (turkey.dashTimer > 0 ? TURKEY.dashBoost : 0);
    // Tall obstacles (the oven) need an earlier jump: the turkey must be near
    // the top of its arc while crossing them. Short ones are forgiving.
    const trigger = obstacle.height >= 100 ? speed * 0.22 : speed * 0.42;
    if (distance < trigger && distance > -20) controls.jump = true;
  }
  const hay = nextHay(world);
  if (hay && turkey.onGround && farmer.gap < 240) {
    const distance = hay.x - turkey.x;
    if (distance < 60 && distance > -hay.width) controls.duck = true;
  }
  if (farmer.gap < 130 && turkey.dashMeter >= 35 && turkey.dashTimer <= 0) {
    controls.dash = true;
  }
  return controls;
}

/** Play the world forward with the autopilot until `stop` says so. */
function playForward(world, stop, maxSeconds) {
  const maxSteps = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < maxSteps; i += 1) {
    const events = world.step(SAMPLE, autopilot(world));
    if (stop(world, events)) break;
    if (world.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: title (fresh farmyard, title screen), farm (mid-run in the farmyard),
 * kitchen (mid-run in the kitchen with the oven and knives), escaped (the forest
 * gate reached). Any other name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'farm') {
    // Stop mid-run in the farmyard once the flock has started: two rescued
    // followers trailing behind the turkey, with a cage ahead.
    playForward(world, (w) => w.distance >= 150 && w.followers.length >= 2, 120);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'kitchen') {
    // Stop in the kitchen once an oven is on screen, so the shot shows the
    // stage's signature hazard (and the knives around it) — with the flock.
    playForward(
      world,
      (w) => w.distance >= 950 && w.followers.length >= 2 && w.obstacles.some((o) => o.kind === 'oven' && o.x > 350 && o.x < 850),
      240,
    );
    return { screen: SCREEN_PLAY };
  }
  if (name === 'escaped') {
    playForward(world, (w, events) => (events & EVENT_ESCAPED) !== 0, 300);
    if (world.over === 'escaped') return { screen: SCREEN_ESCAPED };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'caught') {
    // A careless pilot: never jumps, so the farmer catches the turkey.
    for (let i = 0; i < 2400; i += 1) {
      const events = world.step(SAMPLE, { jump: false, duck: false, dash: false });
      if ((events & EVENT_CAUGHT) !== 0 || world.over) break;
    }
    return { screen: SCREEN_CAUGHT };
  }
  // Title: idle a few seconds so leaves drift and the scene settles.
  for (let i = 0; i < 5 / SAMPLE; i += 1) {
    world.step(SAMPLE, { jump: false, duck: false, dash: false });
  }
  world.reset();
  for (let i = 0; i < 3 / SAMPLE; i += 1) {
    world.step(SAMPLE, { jump: false, duck: false, dash: false });
  }
  void FIELD;
  void ESCAPE_DISTANCE;
  return { screen: SCREEN_TITLE };
}
