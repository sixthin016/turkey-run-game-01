// The turkey: run, jump, dash and hide. Its screen x is fixed; the world scrolls
// past it. Vertical motion is simple gravity; hiding only counts behind a hay bale,
// which the world reports each step.

import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    /** Offset above the ground, in pixels: 0 means feet on the ground. */
    y: 0,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    ducking: false,
    hidden: false,
    hideTimer: 0,
    dashTimer: 0,
    dashMeter: 100,
    invulnerableTimer: 0,
    /** 0..1 run-cycle phase, for the leg animation. */
    runPhase: 0,
    dead: false,

    get airborne() {
      return !this.onGround;
    },
    get canHide() {
      return this.onGround && !this.airborne;
    },

    jump() {
      if (!this.onGround || this.dead) return false;
      this.vy = TURKEY.jumpVelocity;
      this.onGround = false;
      this.ducking = false;
      return true;
    },

    startDash() {
      if (this.dashTimer > 0 || this.dashMeter < TURKEY.dashCost || this.dead) return false;
      this.dashMeter -= TURKEY.dashCost;
      this.dashTimer = TURKEY.dashSeconds;
      return true;
    },

    /** Called when the turkey is hit: returns false while invulnerable. */
    hurt() {
      if (this.invulnerableTimer > 0 || this.dead) return false;
      this.invulnerableTimer = TURKEY.invulnerableSeconds;
      this.hidden = false;
      this.hideTimer = 0;
      return true;
    },

    update(dt, speed, behindHay) {
      if (this.dead) return;
      // Hiding: ducking behind a hay bale while the farmer is near.
      if (this.canHide && behindHay) {
        if (!this.hidden) this.hideTimer = TURKEY.hideSeconds;
        this.hidden = true;
        this.ducking = true;
      } else if (this.hidden) {
        this.hideTimer -= dt;
        if (this.hideTimer <= 0) this.hidden = false;
        this.ducking = this.hidden;
      } else {
        this.ducking = false;
      }
      // Vertical motion: y is the height above the ground, vy positive upward.
      if (!this.onGround) {
        this.vy -= TURKEY.gravity * dt;
        this.y += this.vy * dt;
        if (this.y <= 0) {
          this.y = 0;
          this.vy = 0;
          this.onGround = true;
        }
      }
      if (this.dashTimer > 0) this.dashTimer -= dt;
      if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
      // Dash refills slowly with distance; the world also grants it on pickups.
      this.dashMeter = Math.min(100, this.dashMeter + TURKEY.dashPerMetre * speed * dt * 0.02);
      this.runPhase += dt * (this.dashTimer > 0 ? 22 : 13);
    },

    reset() {
      this.y = 0;
      this.vy = 0;
      this.onGround = true;
      this.ducking = false;
      this.hidden = false;
      this.hideTimer = 0;
      this.dashTimer = 0;
      this.dashMeter = 100;
      this.invulnerableTimer = 0;
      this.runPhase = 0;
      this.dead = false;
    },
  };
}
