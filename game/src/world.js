// The world: the scrolling track, the three stages, obstacle and pickup spawns,
// collisions, score and particles. The turkey stays at a fixed screen x; the
// world scrolls past it. One fixed step at a time, so a staged screenshot scene
// can play the same run forward deterministically.

import {
  FIELD, STEP, STAGES, ESCAPE_DISTANCE, TURKEY, OBSTACLE, PICKUP, LIVES, PALETTE,
} from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';

/** Pixels of scroll that make one metre of distance. */
const PX_PER_METRE = 24;

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_STAGE = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_HIDDEN = 32;

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();

  const world = {
    random,
    turkey,
    farmer,
    distance: 0,
    score: 0,
    lives: LIVES,
    stageIndex: 0,
    scrollX: 0,
    speed: 0,
    obstacles: [],
    pickups: [],
    particles: [],
    leaves: [],
    spawnTimer: 0.9,
    pickupTimer: 1.2,
    leafTimer: 0,
    over: null,
    /** The last event flags of the most recent step, for the main loop's sounds. */
    lastEvents: EVENT_NONE,
    lastPickup: null,
    lastHitKind: null,
    time: 0,

    get stage() {
      return STAGES[this.stageIndex];
    },
    get speedScale() {
      return this.stage.speedScale;
    },

    reset() {
      this.distance = 0;
      this.score = 0;
      this.lives = LIVES;
      this.stageIndex = 0;
      this.scrollX = 0;
      this.speed = 0;
      this.obstacles = [];
      this.pickups = [];
      this.particles = [];
      this.leaves = [];
      this.spawnTimer = 0.9;
      this.pickupTimer = 1.2;
      this.leafTimer = 0;
      this.over = null;
      this.lastEvents = EVENT_NONE;
      this.lastPickup = null;
      this.lastHitKind = null;
      this.lastDash = false;
      this.time = 0;
      turkey.reset();
      farmer.reset();
    },

    /** One fixed step. `controls` is {jump, duck, dash}. Returns event flags. */
    step(dt, controls) {
      this.time += dt;
      this.lastDash = false;
      let events = EVENT_NONE;
      if (this.over) return events;

      if (controls.jump && turkey.jump()) this.lastJump = true;
      if (controls.dash && turkey.startDash()) this.lastDash = true;
      const dashing = turkey.dashTimer > 0;

      // Current scroll speed: stage scale, dash boost, mud slowdown.
      let speed = TURKEY.runSpeed * this.speedScale;
      if (dashing) speed += TURKEY.dashBoost;
      const inMud = this.onMud();
      if (inMud) speed *= 0.55;
      this.speed = speed;
      this.scrollX += speed * dt;
      this.distance += (speed * dt) / PX_PER_METRE;
      this.score += (speed * dt) / PX_PER_METRE;

      // Stage changes as the distance grows.
      const nextStage = STAGES.findIndex((s) => this.distance >= s.from && this.distance < s.to);
      if (nextStage !== -1 && nextStage !== this.stageIndex) {
        this.stageIndex = nextStage;
        events |= EVENT_STAGE;
      }
      if (this.distance >= ESCAPE_DISTANCE) {
        this.over = 'escaped';
        this.burstStars();
        return events | EVENT_ESCAPED;
      }

      // Hiding needs a hay bale under the ducking turkey.
      const behindHay = this.behindHay();
      turkey.update(dt, speed, behindHay);
      if (turkey.hidden && !this.wasHidden) events |= EVENT_HIDDEN;
      this.wasHidden = turkey.hidden;

      farmer.update(dt, {
        turkeyHidden: turkey.hidden,
        turkeyDashing: dashing,
        turkeySlowed: inMud,
        farmerClose: this.stage.farmerClose,
      });
      if (farmer.caught) {
        this.over = 'caught';
        turkey.dead = true;
        return events | EVENT_CAUGHT;
      }

      this.spawnObstacles(dt);
      this.spawnPickups(dt);
      this.moveEntities(dt, speed);
      this.spawnLeaves(dt);
      this.updateParticles(dt);

      // Collisions with obstacles and pickups.
      const hit = this.checkObstacleHit();
      if (hit) {
        if (turkey.hurt()) {
          this.lives -= 1;
          this.lastHitKind = hit;
          events |= EVENT_HIT;
          farmer.onTurkeyHit();
          this.burstFeathers();
          if (this.lives <= 0) {
            this.over = 'caught';
            turkey.dead = true;
            return events | EVENT_CAUGHT;
          }
        }
      }
      const got = this.checkPickup();
      if (got) {
        this.score += got.points;
        if (got.kind === 'feather') turkey.dashMeter = Math.min(100, turkey.dashMeter + PICKUP.feather.dash);
        this.lastPickup = got.kind;
        events |= EVENT_PICKUP;
      }
      this.lastEvents = events;
      return events;
    },

    onMud() {
      if (!turkey.onGround) return false;
      return this.obstacles.some((o) => o.kind === 'mud' && o.x < turkey.x + turkey.width - 8 && o.x + o.width > turkey.x + 8);
    },

    behindHay() {
      if (!turkey.onGround || !turkey.ducking) return false;
      return this.obstacles.some((o) => o.kind === 'hay' && o.x < turkey.x + turkey.width && o.x + o.width > turkey.x);
    },

    spawnObstacles(dt) {
      this.spawnTimer -= dt;
      if (this.spawnTimer > 0) return;
      this.spawnTimer = this.stage.spawnEvery * this.random.range(0.85, 1.25);
      // Keep a fair gap between obstacles: never spawn while the previous one
      // is still near the right edge, or two jumps would overlap.
      if (this.obstacles.some((o) => o.x > FIELD.width - 460)) {
        this.spawnTimer = 0.15;
        return;
      }
      const kind = this.random.pick(this.stage.kinds);
      const def = OBSTACLE[kind];
      const obstacle = { kind, x: FIELD.width + 40, width: def.width, height: def.height };
      if (kind === 'knife') {
        // Knives fall from the sky ahead of the turkey, stick in the ground
        // for a moment (jumpable, like a fence), then fade.
        obstacle.x = FIELD.width * this.random.range(0.75, 1);
        obstacle.y = -90;
        obstacle.fallSpeed = 620;
        obstacle.landed = false;
        obstacle.restTimer = 1.4;
      } else if (kind === 'mud') {
        obstacle.width = def.width * this.random.range(0.9, 1.3);
      } else if (kind === 'pumpkin') {
        obstacle.roll = 0;
      }
      this.obstacles.push(obstacle);
    },

    spawnPickups(dt) {
      this.pickupTimer -= dt;
      if (this.pickupTimer > 0) return;
      this.pickupTimer = this.random.range(1.3, 2.1);
      const roll = this.random.next();
      const kind = roll < 0.62 ? 'corn' : roll < 0.85 ? 'pie' : 'feather';
      const def = PICKUP[kind];
      this.pickups.push({
        kind,
        x: FIELD.width + 30,
        // Corn floats at jump height, pie and feathers a little higher or lower.
        y: kind === 'corn' ? this.random.range(90, 170) : this.random.range(60, 200),
        size: def.size,
        points: def.points,
        bob: this.random.range(0, Math.PI * 2),
      });
    },

    moveEntities(dt, speed) {
      for (const o of this.obstacles) {
        o.x -= speed * dt;
        if (o.kind === 'pumpkin') o.roll += (speed * dt) / 26;
        if (o.kind === 'knife') {
          if (!o.landed) {
            o.y += o.fallSpeed * dt;
            if (o.y >= FIELD.groundY - o.height) {
              o.y = FIELD.groundY - o.height;
              o.landed = true;
            }
          } else {
            o.restTimer -= dt;
          }
        }
      }
      this.obstacles = this.obstacles.filter(
        (o) => o.x + o.width > -80 && (o.kind !== 'knife' || !o.landed || o.restTimer > 0),
      );
      for (const p of this.pickups) {
        p.x -= speed * dt;
        p.bob += dt * 4;
      }
      this.pickups = this.pickups.filter((p) => p.x + p.size > -40);
    },

    spawnLeaves(dt) {
      this.leafTimer -= dt;
      if (this.leafTimer > 0 || this.stageIndex === 2) return;
      this.leafTimer = 0.22;
      this.leaves.push({
        x: this.random.range(0, FIELD.width),
        y: -12,
        vy: this.random.range(28, 60),
        sway: this.random.range(0, Math.PI * 2),
        color: this.random.pick(PALETTE.leaf),
        size: this.random.range(7, 13),
      });
      if (this.leaves.length > 40) this.leaves.shift();
    },

    updateParticles(dt) {
      for (const leaf of this.leaves) {
        leaf.y += leaf.vy * dt;
        leaf.sway += dt * 2;
        leaf.x += Math.sin(leaf.sway) * 26 * dt;
      }
      this.leaves = this.leaves.filter((l) => l.y < FIELD.height + 20);
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 500 * dt;
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
    },

    burstFeathers() {
      for (let i = 0; i < 14; i += 1) {
        this.particles.push({
          x: turkey.x + 30,
          y: FIELD.groundY - 60,
          vx: this.random.range(-160, 160),
          vy: this.random.range(-260, -40),
          life: this.random.range(0.5, 1.1),
          color: this.random.pick(['#f5f0e1', '#8a5230', '#d2691e']),
          size: this.random.range(4, 9),
        });
      }
    },

    burstStars() {
      for (let i = 0; i < 40; i += 1) {
        this.particles.push({
          x: turkey.x + this.random.range(-40, 120),
          y: FIELD.groundY - this.random.range(0, 260),
          vx: this.random.range(-60, 60),
          vy: this.random.range(-220, -40),
          life: this.random.range(0.8, 1.6),
          color: this.random.pick(['#f2c94c', '#fff6e0', '#8ad44a']),
          size: this.random.range(4, 9),
        });
      }
    },

    /** AABB test between the turkey and an obstacle. Returns the kind hit, or null. */
    checkObstacleHit() {
      if (turkey.invulnerableTimer > 0) return null;
      const tTop = FIELD.groundY - turkey.y - (turkey.ducking ? 44 : turkey.height);
      const tBottom = FIELD.groundY - turkey.y;
      const tLeft = turkey.x + 8;
      const tRight = turkey.x + turkey.width - 8;
      for (const o of this.obstacles) {
        if (o.kind === 'mud' || o.kind === 'hay') continue;
        let oTop;
        let oBottom;
        if (o.kind === 'knife') {
          oTop = o.y;
          oBottom = o.y + o.height;
        } else {
          oTop = FIELD.groundY - o.height;
          oBottom = FIELD.groundY;
        }
        const oLeft = o.x + 4;
        const oRight = o.x + o.width - 4;
        if (tRight > oLeft && tLeft < oRight && tBottom > oTop + 6 && tTop < oBottom - 4) return o.kind;
      }
      return null;
    },

    checkPickup() {
      const tTop = FIELD.groundY - turkey.y - turkey.height;
      const tBottom = FIELD.groundY - turkey.y;
      const tLeft = turkey.x;
      const tRight = turkey.x + turkey.width;
      for (let i = 0; i < this.pickups.length; i += 1) {
        const p = this.pickups[i];
        const bobY = Math.sin(p.bob) * 6;
        const pTop = FIELD.groundY - p.y - p.size / 2 + bobY;
        const pBottom = FIELD.groundY - p.y + p.size / 2 + bobY;
        if (tRight > p.x - p.size / 2 && tLeft < p.x + p.size / 2 && tBottom > pTop && tTop < pBottom) {
          this.pickups.splice(i, 1);
          return { kind: p.kind, points: p.points };
        }
      }
      return null;
    },
  };

  return world;
}
