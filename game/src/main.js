// Turkey Run: the game loop, the screen state machine and the wiring between
// input, world, audio and renderer. ?shot=<scene>&seed=<n> stages a screenshot
// scene instead of starting at the title screen.

import { FIELD, STEP, BEST_KEY } from './config.js';
import { makeRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_HIT, EVENT_PICKUP, EVENT_STAGE, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HIDDEN, EVENT_GRAB, EVENT_RESCUE } from './world.js';
import { drawFrame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(makeRandom(seed * 7919 + 13));

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}

let screen = SCREEN_TITLE;
let time = 0;
let accumulator = 0;
let lastNow = performance.now();
let shake = 0;

function saveBest() {
  const score = Math.floor(world.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just does not persist.
    }
  }
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.gobble();
  setStatus('Running! Jump with Space, hide in hay with Down, dash with Shift.');
}

function endRun(escaped) {
  saveBest();
  screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  if (escaped) {
    audio.fanfare();
    setStatus(`Escaped! Score ${Math.floor(world.score)}. Press Enter to run again.`);
  } else {
    audio.caught();
    setStatus(`Caught! Score ${Math.floor(world.score)}. Press Enter to run again.`);
  }
}

function setStatus(message) {
  if (statusEl) statusEl.textContent = message;
}

/** Resize the canvas to the window while keeping the 1280x720 logical field. */
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

function handleMenuInput() {
  const click = input.takeClick();
  const enter = input.wasPressed('Enter');
  if (click || enter) return true;
  return false;
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  time += dt;
  audio.unlock();

  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Muted.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    // The title idles: leaves drift, the farmer waits off-screen. If the
    // idling turkey ever gets caught, reset so the title keeps breathing.
    accumulator += dt;
    while (accumulator >= STEP) {
      world.step(STEP, { jump: false, duck: false, dash: false });
      accumulator -= STEP;
      if (world.over) world.reset();
    }
    if (handleMenuInput()) startRun();
  } else if (screen === SCREEN_PLAY) {
    if (input.wasPressed('KeyR')) {
      startRun();
    } else {
      accumulator += dt;
      while (accumulator >= STEP) {
        // A fresh press jumps at once; holding jump re-jumps on landing.
        const jumpPressed = input.wasPressed('Space') || input.wasPressed('ArrowUp') || input.wasPressed('KeyW');
        const controls = {
          jump: jumpPressed || (input.jump && world.turkey.onGround),
          duck: input.downKey,
          dash: input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight') || input.wasPressed('KeyX'),
        };
        const events = world.step(STEP, controls);
        if (world.lastDash) audio.dash();
        if (events & EVENT_HIT) {
          audio.hit();
          shake = 0.35;
          setStatus('Ouch! The farmer is gaining on you!');
        }
        if (events & EVENT_PICKUP) {
          if (world.lastPickup === 'feather') audio.feather();
          else audio.pickup();
        }
        if (events & EVENT_STAGE) {
          setStatus(`${world.stage.name} — it gets harder from here.`);
        }
        if (events & EVENT_HIDDEN) {
          audio.hide();
          setStatus('Hidden! The farmer lost your trail.');
        }
        if (events & EVENT_RESCUE) {
          audio.rescue();
          setStatus(`${world.lastRescueName} is free and joins your flock!`);
        }
        if (events & EVENT_GRAB) {
          audio.grab();
          setStatus(`The farmer grabbed ${world.lastGrabName}! Your flock took the hit.`);
        }
        if (world.farmer.alarmDue()) audio.alarm();
        if (events & EVENT_CAUGHT) endRun(false);
        else if (events & EVENT_ESCAPED) endRun(true);
        accumulator -= STEP;
        if (world.over) break;
      }
      if (world.farmer.lunging) shake = Math.max(shake, 0.08);
    }
  } else {
    // Caught or escaped: wait for restart.
    if (handleMenuInput() || input.wasPressed('KeyR')) startRun();
  }

  // Draw, with a little shake while the farmer lunges or after a hit.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const scale = canvas.width / FIELD.width;
  ctx.scale(scale, scale);
  if (shake > 0) {
    shake -= dt;
    const magnitude = Math.min(7, shake * 22);
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawFrame(ctx, world, screen, best, time);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage the scene, draw one settled frame, then keep
  // rendering it (the animation is deterministic per frame, so the shot is
  // stable). No audio: there is no user gesture in this mode.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_ESCAPED) saveBest();
  // Let the renderer settle for a few frames, then expose a ready flag the
  // screenshot tool waits for.
  let settled = 0;
  const settle = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(canvas.width / FIELD.width, canvas.width / FIELD.width);
    drawFrame(ctx, world, screen, best, 1.2);
    settled += 1;
    if (settled >= 3) {
      document.title = `shot-ready:${shotName}`;
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(settle);
  };
  requestAnimationFrame(settle);
} else {
  setStatus('Turkey Run. Press Enter or click to start.');
  requestAnimationFrame(frame);
}
