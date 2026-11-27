// Every pixel of Turkey Run, drawn on one canvas: the autumn farm and kitchen,
// the turkey and the farmer, the HUD and the title and end screens. All art is
// vector shapes drawn here — no image files, nothing loaded over the network.

import { FIELD, PALETTE, FONT, ESCAPE_DISTANCE } from './config.js';
import { FARMER_LUNGE, FARMER_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(30, 12, 4, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The sky and ground for the current stage, with parallax silhouettes. */
export function drawBackground(ctx, world) {
  const stage = world.stageIndex;
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  if (stage === 2) {
    sky.addColorStop(0, '#3a1c10');
    sky.addColorStop(0.55, '#7a3a1a');
    sky.addColorStop(1, '#c98a2e');
  } else {
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.5, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low autumn sun with a glow.
  const sunX = 1020;
  const sunY = 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 236, 200, 0.5)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - world.scrollX * 0.08) % (FIELD.width + 260) + FIELD.width + 260) % (FIELD.width + 260) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 8, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage === 2) {
    drawKitchenBackdrop(ctx, world);
  } else {
    drawFarmBackdrop(ctx, world);
  }

  // Ground.
  const groundColors = [PALETTE.groundFarm, PALETTE.groundBarn, PALETTE.groundKitchen];
  ctx.fillStyle = groundColors[stage];
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // Grass tufts / floor boards scrolling past.
  ctx.strokeStyle = stage === 2 ? 'rgba(255, 220, 160, 0.25)' : 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 2;
  for (let x = -((world.scrollX * 1) % 90); x < FIELD.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 14);
    ctx.lineTo(x + 12, FIELD.groundY + 26);
    ctx.stroke();
  }
}

function drawFarmBackdrop(ctx, world) {
  const base = FIELD.groundY;
  // Distant tree line.
  ctx.fillStyle = 'rgba(60, 30, 12, 0.55)';
  for (let i = 0; i < 9; i += 1) {
    const tx = ((i * 173 - world.scrollX * 0.25) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
    ctx.beginPath();
    ctx.arc(tx, base - 46, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(tx - 8, base - 50, 16, 52);
  }
  // Farmhouse and barn silhouettes, parallax.
  const houseX = ((980 - world.scrollX * 0.4) % (FIELD.width + 700) + FIELD.width + 700) % (FIELD.width + 700) - 350;
  ctx.fillStyle = 'rgba(48, 22, 10, 0.8)';
  ctx.fillRect(houseX, base - 150, 190, 150);
  ctx.beginPath();
  ctx.moveTo(houseX - 14, base - 150);
  ctx.lineTo(houseX + 95, base - 215);
  ctx.lineTo(houseX + 204, base - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 122, 0.85)';
  ctx.fillRect(houseX + 30, base - 110, 26, 30);
  ctx.fillRect(houseX + 120, base - 110, 26, 30);
  // Fence posts scrolling past.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.7)';
  for (let x = -((world.scrollX) % 120); x < FIELD.width; x += 120) {
    ctx.fillRect(x, base - 52, 8, 52);
  }
  ctx.fillRect(0, base - 52, FIELD.width, 6);
  ctx.fillRect(0, base - 30, FIELD.width, 6);
}

function drawKitchenBackdrop(ctx, world) {
  const base = FIELD.groundY;
  // A window with the farm outside it, and pans hanging on the wall.
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(920, 110, 190, 130);
  ctx.fillStyle = '#2e1a4e';
  ctx.fillRect(930, 120, 170, 110);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1015, 175, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a9a3a';
  ctx.fillRect(930, 205, 170, 25);
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(1010, 120, 8, 110);
  ctx.fillRect(930, 170, 170, 8);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(905, 240, 220, 10);
  ctx.fillStyle = '#3a3a44';
  for (let i = 0; i < 3; i += 1) {
    const px = 130 + i * 80;
    ctx.beginPath();
    ctx.arc(px, 130, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px - 3, 100, 6, 12);
  }
  // Checkered floor line.
  ctx.fillStyle = 'rgba(255, 220, 160, 0.18)';
  for (let x = 0; x < FIELD.width; x += 80) {
    ctx.fillRect(x, base - 8, 40, 8);
  }
  void world;
}

/** The turkey, drawn facing right, mid-stride. */
export function drawTurkey(ctx, turkey, time) {
  const feetY = FIELD.groundY - turkey.y;
  const x = turkey.x;
  const duck = turkey.ducking;
  const hidden = turkey.hidden;
  const blink = turkey.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const legSwing = Math.sin(turkey.runPhase) * (turkey.onGround ? 14 : 6);
  const bodyY = feetY - (duck ? 26 : 44);

  // Legs.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 26, bodyY + 22);
  ctx.lineTo(x + 26 + legSwing, feetY - 2);
  ctx.moveTo(x + 44, bodyY + 22);
  ctx.lineTo(x + 44 - legSwing, feetY - 2);
  ctx.stroke();

  // Tail fan: five feathers.
  ctx.save();
  ctx.translate(x + 6, bodyY + 8);
  for (let i = 0; i < 5; i += 1) {
    const angle = -2.2 + i * 0.55;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.turkeyTail[i];
    ctx.beginPath();
    ctx.ellipse(-16, 0, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + 34, bodyY + 8, 34, duck ? 20 : 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + 22, bodyY + 18, 20, 12, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + 30, bodyY + 6, 20, 10, -0.5 + Math.sin(turkey.runPhase) * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle and eye.
  const headX = x + 62;
  const headY = bodyY - (duck ? 6 : 22);
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 26, headY + 3);
  ctx.lineTo(headX + 10, headY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(headX + 8, headY + 12, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(headX + 5, headY - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();

  if (hidden) {
    ctx.globalAlpha = 1;
    text(ctx, 'HIDDEN', x + 34, bodyY - 46, 20, PALETTE.good);
  }
  ctx.globalAlpha = 1;
}

/** The farmer, chasing from the left, pitchfork in hand. */
export function drawFarmer(ctx, farmer, world) {
  const gap = farmer.gap;
  const x = world.turkey.x - gap - 40;
  if (x < -160) return;
  const feetY = FIELD.groundY;
  const swing = Math.sin(farmer.runPhase) * 16;
  const searching = farmer.mood === FARMER_SEARCH;
  const look = searching ? Math.sin(farmer.searchTimer * 2.4) * 10 : 0;

  // Legs (overalls).
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 22, feetY - 52);
  ctx.lineTo(x + 22 + swing, feetY - 2);
  ctx.moveTo(x + 38, feetY - 52);
  ctx.lineTo(x + 38 - swing, feetY - 2);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.farmerShirt;
  rr(ctx, x + 8, feetY - 108, 52, 58, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 8, feetY - 66, 52, 16);
  // Arm + pitchfork, reaching forward.
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 52, feetY - 92);
  ctx.lineTo(x + 78, feetY - 78);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 78, feetY - 130);
  ctx.lineTo(x + 78, feetY - 40);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 78 + i * 7, feetY - 130);
    ctx.lineTo(x + 78 + i * 7, feetY - 152);
    ctx.stroke();
  }
  // Head with hat, looking toward the turkey.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 36 + look, feetY - 122, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 36 + look, feetY - 134, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 20 + look, feetY - 154, 32, 22);
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(x + 42 + look, feetY - 124, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Angry brow.
  ctx.strokeStyle = '#14100c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 36 + look, feetY - 130);
  ctx.lineTo(x + 48 + look, feetY - 127);
  ctx.stroke();

  if (farmer.mood === FARMER_LUNGE) {
    text(ctx, 'RUN!', x + 36, feetY - 180, 26, PALETTE.danger);
  } else if (searching) {
    text(ctx, '...where did it go?', x + 36, feetY - 180, 18, PALETTE.muted);
  }
}

function drawCage(ctx, o) {
  const base = FIELD.groundY;
  // A wooden crate with bars: a turkey waits inside, beak poking out.
  ctx.fillStyle = '#6b4423';
  rr(ctx, o.x, base - o.height, o.width, o.height, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 12, 4, 0.55)';
  ctx.fillRect(o.x + 8, base - o.height + 8, o.width - 16, o.height - 16);
  // The prisoner: a small blue head and beak between the bars.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2, base - o.height + 30, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(o.x + o.width / 2 + 8, base - o.height + 28);
  ctx.lineTo(o.x + o.width / 2 + 22, base - o.height + 32);
  ctx.lineTo(o.x + o.width / 2 + 8, base - o.height + 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2 + 4, base - o.height + 27, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Bars.
  ctx.fillStyle = '#8a5a2e';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(o.x + 14 + i * 22, base - o.height + 6, 6, o.height - 12);
  }
  if (o.x > 60 && o.x + o.width < FIELD.width - 60) text(ctx, 'FREE ME!', o.x + o.width / 2, base - o.height - 16, 15, PALETTE.good);
}

export function drawCages(ctx, world) {
  for (const c of world.cages) drawCage(ctx, c);
}

/** The rescued flock, trailing behind the player, each drawn smaller. */
export function drawFollowers(ctx, world, time) {
  for (const f of world.followers) {
    const feetY = FIELD.groundY - f.y;
    ctx.save();
    ctx.translate(f.x, feetY);
    ctx.scale(0.78, 0.78);
    ctx.translate(-f.x, -feetY);
    drawTurkey(ctx, f, time);
    ctx.restore();
  }
}

function drawFence(ctx, o) {
  const base = FIELD.groundY;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(o.x, base - o.height, 8, o.height);
  ctx.fillRect(o.x + o.width - 8, base - o.height, 8, o.height);
  ctx.fillRect(o.x, base - o.height, o.width, 9);
  ctx.fillRect(o.x, base - o.height + 24, o.width, 9);
}

function drawPumpkin(ctx, o) {
  const base = FIELD.groundY;
  ctx.save();
  ctx.translate(o.x + o.width / 2, base - o.height / 2);
  ctx.rotate(o.roll || 0);
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.arc(0, 0, o.width / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8452c';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 10, 0, 8, o.width / 2 - 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a9a3a';
  ctx.fillRect(-3, -o.height / 2 - 8, 6, 12);
  ctx.restore();
}

function drawMud(ctx, o) {
  const base = FIELD.groundY;
  ctx.fillStyle = '#4a2f1a';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, base - 4, o.width / 2, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2 - 20, base - 6, 22, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(o.x + o.width / 2 + 24, base - 5, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.x > 40 && o.x + o.width < FIELD.width - 40) text(ctx, 'MUD!', o.x + o.width / 2, base - 34, 15, '#d8c49a');
}

function drawHay(ctx, o) {
  const base = FIELD.groundY;
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, base - o.height / 2 + 8, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a87c1e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(o.x + o.width / 2, base - o.height / 2 + 8, 14 + i * 8, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  if (o.x > 60 && o.x + o.width < FIELD.width - 60) text(ctx, 'HIDE: hold ↓', o.x + o.width / 2, base - o.height - 16, 14, PALETTE.muted);
}

function drawKnife(ctx, o, time) {
  // A carving knife falling from the sky, spinning slightly.
  const cx = o.x + o.width / 2;
  const cy = o.y + o.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 3 + o.x) * 0.12);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-6, -o.height / 2);
  ctx.lineTo(6, -o.height / 2);
  ctx.lineTo(0, o.height / 2 - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  rr(ctx, -6, o.height / 2 - 20, 12, 20, 4);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 90, 78, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(o.x - 8, o.y + o.height + 8);
  ctx.lineTo(o.x + o.width + 8, o.y + o.height + 8);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawOven(ctx, o, time) {
  const base = FIELD.groundY;
  // The oven: a big dark box with a glowing door and flames licking out.
  ctx.fillStyle = PALETTE.ovenBody;
  rr(ctx, o.x, base - o.height, o.width, o.height, 10);
  ctx.fill();
  ctx.fillStyle = '#2a2a33';
  rr(ctx, o.x + 18, base - o.height + 22, o.width - 36, 62, 6);
  ctx.fill();
  const flicker = 0.75 + Math.sin(time * 11 + o.x) * 0.25;
  ctx.fillStyle = `rgba(242, 201, 76, ${flicker})`;
  ctx.fillRect(o.x + 24, base - o.height + 28, o.width - 48, 50);
  ctx.fillStyle = '#d63c1e';
  ctx.beginPath();
  ctx.moveTo(o.x + 26, base - o.height + 74);
  ctx.lineTo(o.x + o.width - 26, base - o.height + 74);
  ctx.lineTo(o.x + o.width / 2, base - o.height + 96);
  ctx.closePath();
  ctx.fill();
  // Flames above the door: jump over these.
  for (let i = 0; i < 3; i += 1) {
    const fx = o.x + 30 + i * 45;
    const fh = 34 + Math.sin(time * 9 + i * 2.1) * 10;
    ctx.fillStyle = PALETTE.ovenFire[i % 3];
    ctx.beginPath();
    ctx.moveTo(fx - 12, base - o.height + 22);
    ctx.quadraticCurveTo(fx, base - o.height + 22 - fh, fx + 12, base - o.height + 22);
    ctx.closePath();
    ctx.fill();
  }
  text(ctx, 'THE OVEN!', o.x + o.width / 2, base - o.height - 52, 18, PALETTE.danger);
}

export function drawObstacles(ctx, world, time) {
  for (const o of world.obstacles) {
    if (o.kind === 'fence') drawFence(ctx, o);
    else if (o.kind === 'pumpkin') drawPumpkin(ctx, o);
    else if (o.kind === 'mud') drawMud(ctx, o);
    else if (o.kind === 'hay') drawHay(ctx, o);
    else if (o.kind === 'knife') drawKnife(ctx, o, time);
    else if (o.kind === 'oven') drawOven(ctx, o, time);
  }
}

export function drawPickups(ctx, world) {
  for (const p of world.pickups) {
    const bobY = Math.sin(p.bob) * 6;
    const y = FIELD.groundY - p.y + bobY;
    if (p.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(p.x, y, 12, 17, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a9a3a';
      ctx.fillRect(p.x - 2, y + 14, 4, 12);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x, y, 12, 17, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.moveTo(p.x - 16, y + 10);
      ctx.lineTo(p.x + 16, y + 10);
      ctx.lineTo(p.x, y - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2e3c2';
      ctx.beginPath();
      ctx.arc(p.x, y + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden feather: a dash refill.
      ctx.fillStyle = PALETTE.feather;
      ctx.save();
      ctx.translate(p.x, y);
      ctx.rotate(-0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.panelEdge;
      ctx.beginPath();
      ctx.arc(p.x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawParticles(ctx, world) {
  for (const leaf of world.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(Math.sin(leaf.sway) * 0.6);
    ctx.fillStyle = leaf.color;
    ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHearts(ctx, x, y, lives) {
  for (let i = 0; i < 3; i += 1) {
    const hx = x + i * 34;
    ctx.fillStyle = i < lives ? '#ff5a4e' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, y + 8);
    ctx.bezierCurveTo(hx - 12, y - 4, hx - 22, y + 8, hx, y + 20);
    ctx.bezierCurveTo(hx + 22, y + 8, hx + 12, y - 4, hx, y + 8);
    ctx.fill();
  }
}

/** The in-play HUD: score, distance, stage, lives, dash and the farmer meter. */
export function drawHUD(ctx, world, best) {
  panel(ctx, 16, 14, 620, 64);
  text(ctx, `SCORE ${Math.floor(world.score)}`, 36, 34, 24, PALETTE.text, 'left');
  text(ctx, `BEST ${best}`, 36, 62, 15, PALETTE.muted, 'left');
  text(ctx, `${Math.floor(world.distance)} m / ${ESCAPE_DISTANCE} m`, 320, 34, 22, PALETTE.text, 'left');
  text(ctx, world.stage.name, 320, 62, 15, PALETTE.panelEdge, 'left');
  drawHearts(ctx, 545, 26, world.lives);
  text(ctx, `FLOCK ${world.followers.length}/5`, 545, 62, 13, PALETTE.good, 'left');

  // Dash meter.
  panel(ctx, 652, 14, 180, 64);
  text(ctx, 'DASH [SHIFT]', 662, 32, 13, PALETTE.muted, 'left');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  rr(ctx, 662, 44, 160, 14, 7);
  ctx.fill();
  ctx.fillStyle = world.turkey.dashMeter >= 35 ? '#8ad44a' : '#e8a33c';
  rr(ctx, 662, 44, 160 * (world.turkey.dashMeter / 100), 14, 7);
  ctx.fill();

  // Farmer proximity meter.
  panel(ctx, 848, 14, 300, 64);
  text(ctx, 'FARMER', 862, 32, 13, PALETTE.muted, 'left');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  rr(ctx, 862, 44, 200, 14, 7);
  ctx.fill();
  const closeness = world.farmer.closeness;
  ctx.fillStyle = closeness > 0.75 ? PALETTE.danger : closeness > 0.45 ? '#e8a33c' : '#8ad44a';
  rr(ctx, 862, 44, 200 * closeness, 14, 7);
  ctx.fill();
  text(ctx, world.farmer.searching ? 'SEARCHING…' : world.farmer.lunging ? 'RUN!' : 'CHASING', 1072, 51, 15, closeness > 0.75 ? PALETTE.danger : PALETTE.text, 'left');

  // Controls hint, bottom left.
  text(ctx, 'SPACE jump  •  ↓ hide in hay  •  SHIFT dash  •  M mute', 16, FIELD.height - 18, 15, 'rgba(255, 246, 224, 0.75)', 'left');
}

export function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'TURKEY RUN', FIELD.width / 2, 150, 92, PALETTE.text);
  text(ctx, 'Escape Thanksgiving!', FIELD.width / 2, 220, 34, PALETTE.panelEdge);
  text(ctx, 'The farmer is coming. The oven is hot. Run, little turkey, run.', FIELD.width / 2, 262, 20, PALETTE.muted);

  // A big turkey portrait, drawn by the same turkey artist, scaled up.
  ctx.save();
  ctx.translate(FIELD.width / 2 - 130, 330);
  ctx.scale(2.1, 2.1);
  // Draw the turkey body by hand at this scale (feet at local y 76).
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 60);
  ctx.lineTo(20, 76);
  ctx.moveTo(44, 60);
  ctx.lineTo(50, 76);
  ctx.stroke();
  ctx.save();
  ctx.translate(6, 46);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate(-2.2 + i * 0.55);
    ctx.fillStyle = PALETTE.turkeyTail[i];
    ctx.beginPath();
    ctx.ellipse(-16, 0, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(34, 46, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(62, 16, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(72, 14);
  ctx.lineTo(88, 19);
  ctx.lineTo(72, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(70, 28, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(67, 13, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  panel(ctx, FIELD.width / 2 - 330, 520, 660, 116);
  text(ctx, 'HOW TO PLAY', FIELD.width / 2, 542, 18, PALETTE.panelEdge);
  text(ctx, 'SPACE / ↑  jump fences, pumpkins & the oven', FIELD.width / 2, 568, 17, PALETTE.text);
  text(ctx, '↓  hide in a hay bale when the farmer is close  •  SHIFT  dash away', FIELD.width / 2, 592, 17, PALETTE.text);
  text(ctx, 'Run through a cage to free a turkey — it joins your flock!', FIELD.width / 2, 616, 17, PALETTE.good);
  text(ctx, 'Collect corn & pie. Free the flock. Reach the forest gate at 1200 m!', FIELD.width / 2, 652, 17, PALETTE.text);
  text(ctx, '▶  CLICK or press ENTER to start', FIELD.width / 2, 688, 24, PALETTE.good);
  if (best > 0) text(ctx, `Best score: ${best}`, FIELD.width / 2, 96, 20, PALETTE.muted);
}

export function drawEnd(ctx, world, best, escaped) {
  ctx.fillStyle = escaped ? 'rgba(20, 50, 10, 0.5)' : 'rgba(50, 8, 4, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (escaped) {
    text(ctx, 'ESCAPED!', FIELD.width / 2, 170, 96, PALETTE.good);
    if (world.rescuedTotal > 0) {
      text(ctx, `You made it to the woods — with ${world.followers.length} friend${world.followers.length === 1 ? '' : 's'} beside you!`, FIELD.width / 2, 240, 24, PALETTE.text);
    } else {
      text(ctx, 'You made it to the woods. Thanksgiving is cancelled — for you.', FIELD.width / 2, 240, 24, PALETTE.text);
    }
    text(ctx, 'The farmer is still looking. The turkey is already gone.', FIELD.width / 2, 276, 18, PALETTE.muted);
  } else {
    text(ctx, 'CAUGHT!', FIELD.width / 2, 170, 96, PALETTE.danger);
    text(ctx, 'The farmer got you… and the oven was already hot.', FIELD.width / 2, 240, 24, PALETTE.text);
    text(ctx, 'Tip: dash with SHIFT when the farmer lunges, hide in hay with ↓.', FIELD.width / 2, 276, 18, PALETTE.muted);
  }
  panel(ctx, FIELD.width / 2 - 240, 320, 480, 180);
  text(ctx, `SCORE  ${Math.floor(world.score)}`, FIELD.width / 2, 356, 30, PALETTE.text);
  text(ctx, `DISTANCE  ${Math.floor(world.distance)} m`, FIELD.width / 2, 392, 22, PALETTE.text);
  text(ctx, `FLOCK RESCUED  ${world.rescuedTotal}`, FIELD.width / 2, 428, 22, PALETTE.good);
  text(ctx, `BEST  ${Math.max(best, Math.floor(world.score))}`, FIELD.width / 2, 464, 22, PALETTE.muted);
  text(ctx, '▶  CLICK or press ENTER to run again', FIELD.width / 2, 540, 26, PALETTE.good);
  text(ctx, 'R restarts too', FIELD.width / 2, 580, 16, PALETTE.muted);
}

/** Draw one frame for the given screen over the world. */
export function drawFrame(ctx, world, screen, best, time) {
  drawBackground(ctx, world);
  drawParticles(ctx, world);
  // End screens show the turkey and its flock, not the hazards: a floating
  // knife or a cut-off "THE OVEN!" behind the panel reads as a bug.
  if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
    drawObstacles(ctx, world, time);
    drawCages(ctx, world);
    drawPickups(ctx, world);
  }
  if (screen === SCREEN_PLAY || screen === SCREEN_CAUGHT) {
    drawFarmer(ctx, world.farmer, world);
  }
  if (screen !== SCREEN_TITLE) {
    drawFollowers(ctx, world, time);
    drawTurkey(ctx, world.turkey, time);
  }
  if (screen === SCREEN_PLAY) {
    drawHUD(ctx, world, best);
    if (world.toast) {
      text(ctx, world.toast.text, FIELD.width / 2, 130, 26, world.toast.text.startsWith('THE FARMER') ? PALETTE.danger : PALETTE.good);
    }
    if (world.turkey.hidden) {
      text(ctx, 'HIDDEN — the farmer lost you!', FIELD.width / 2, world.toast ? 170 : 130, 24, PALETTE.good);
    }
  } else if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, best);
  } else if (screen === SCREEN_CAUGHT) {
    drawEnd(ctx, world, best, false);
  } else if (screen === SCREEN_ESCAPED) {
    drawEnd(ctx, world, best, true);
  }
}
