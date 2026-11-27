// The farmer: he chases the turkey from the left edge. He is a gap, not a position
// on the track: the gap in pixels between him and the turkey grows when the turkey
// dashes or hides, and closes when the turkey is slowed or hit. Three moods:
// CHASE (steady closing), SEARCH (the turkey is hidden: he stops, looks around,
// the gap opens again) and LUNGE (very close: he sprints, the screen warns RUN!).

import { FARMER } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_LUNGE = 'lunge';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    mood: FARMER_CHASE,
    /** 0..1 run-cycle phase, for the leg animation. */
    runPhase: 0,
    /** Seconds since the last alarm pulse (the lunge warning sound). */
    alarmTimer: 0,
    /** How long the farmer has been searching, for his look-around animation. */
    searchTimer: 0,

    get caught() {
      return this.gap <= FARMER.catchGap;
    },
    get lunging() {
      return this.mood === FARMER_LUNGE;
    },
    get searching() {
      return this.mood === FARMER_SEARCH;
    },
    /** 0..1: how close the farmer is (1 = about to grab). */
    get closeness() {
      return 1 - Math.max(0, Math.min(1, (this.gap - FARMER.catchGap) / (FARMER.maxGap - FARMER.catchGap)));
    },

    /** The turkey was hit: the farmer stops to laugh, the gap opens a little. */
    onTurkeyHit() {
      this.gap = Math.min(FARMER.maxGap, this.gap + FARMER.hitBounce);
    },

    update(dt, { turkeyHidden, turkeyDashing, turkeySlowed, farmerClose }) {
      if (turkeyHidden) {
        this.mood = FARMER_SEARCH;
        this.searchTimer += dt;
        this.gap = Math.min(FARMER.maxGap, this.gap + FARMER.hideOpenPerSecond * dt);
        this.runPhase += dt * 2;
        return;
      }
      this.searchTimer = 0;
      if (this.gap <= FARMER.lungeGap) {
        this.mood = FARMER_LUNGE;
      } else {
        this.mood = FARMER_CHASE;
      }
      let close = FARMER.closePerSecond + farmerClose;
      if (turkeySlowed) close += FARMER.slowClosePerSecond;
      if (this.mood === FARMER_LUNGE) close += 55;
      this.gap -= close * dt;
      if (turkeyDashing) this.gap += FARMER.dashOpenPerSecond * dt;
      this.gap = Math.max(FARMER.catchGap - 40, Math.min(FARMER.maxGap, this.gap));
      this.runPhase += dt * (this.mood === FARMER_LUNGE ? 20 : 12);
      this.alarmTimer += dt;
    },

    /** True when a lunge alarm pulse is due (about twice a second). */
    alarmDue() {
      if (this.mood !== FARMER_LUNGE) return false;
      if (this.alarmTimer >= 0.5) {
        this.alarmTimer = 0;
        return true;
      }
      return false;
    },

    reset() {
      this.gap = FARMER.startGap;
      this.mood = FARMER_CHASE;
      this.runPhase = 0;
      this.alarmTimer = 0;
      this.searchTimer = 0;
    },
  };
}
