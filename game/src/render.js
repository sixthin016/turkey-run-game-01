// Turkey Run v3 — every pixel drawn on one canvas: a dense autumn farm, a
// real kitchen interior, and the pine woods at the end of the escape. All art
// is vector shapes drawn here, with deterministic texture (a tiny integer hash
// scatters speckles, grass and wood grain so the picture reads as textured,
// not flat) — no image files, nothing loaded over the network.

import { FIELD, PALETTE, FONT, ESCAPE_DISTANCE } from './config.js';
import { FARMER_LUNGE, FARMER_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

/** Deterministic 0..1 hash of one integer — texture without any RNG state. */
function hash(n) {
  let h = (n | 0) * 2654435761;
  h ^= h >>> 15;
  h = (h * 2246822519) | 0;
  h ^= h >>> 13;
  return ((h >>> 0) % 10000) / 10000;
}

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

/** One leafy canopy: a cluster of overlapping circles in autumn colours. */
function canopy(ctx, cx, cy, r, baseColor) {
  const shades = ['#b8452c', '#d2691e', '#e8a33c', '#7a9a3a', '#8a5a1e'];
  for (let i = 0; i < 7; i += 1) {
    const a = hash(Math.floor(cx) * 31 + i * 7) * Math.PI * 2;
    const d = hash(Math.floor(cy) * 17 + i * 3) * r * 0.55;
    ctx.fillStyle = i === 0 ? baseColor : shades[(i + Math.floor(cx / 50)) % shades.length];
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, r * (0.45 + hash(i * 13 + Math.floor(cx)) * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A pine tree: stacked dark-green triangles with a trunk and snow-free tips. */
function pine(ctx, x, base, h, w) {
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(x - 4, base - h * 0.18, 8, h * 0.18);
  const greens = ['#1d4a22', '#27632c', '#2f7a35'];
  for (let i = 0; i < 3; i += 1) {
    const ty = base - h * (0.15 + i * 0.28);
    const tw = w * (1 - i * 0.26);
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.34);
    ctx.lineTo(x + tw / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

/** The sky and ground for the current stage. Kitchen is an interior (no sky
 * at all); the escaped screen is the pine woods; farm and barn are outdoors. */
export function drawBackground(ctx, world, screen) {
  const stage = world.stageIndex;
  const base = FIELD.groundY;
  if (screen === SCREEN_ESCAPED) {
    drawWoodsBackground(ctx, world);
    return;
  }
  if (stage === 2) {
    drawKitchenInterior(ctx, world);
    return;
  }

  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.5, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low autumn sun, tucked bottom-right of the HUD so it is never covered.
  const sunX = 1190;
  const sunY = 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 170);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 170, sunY - 170, 340, 340);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, two depths.
  ctx.fillStyle = 'rgba(255, 236, 200, 0.55)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 300 - world.scrollX * 0.08) % (FIELD.width + 280) + FIELD.width + 280) % (FIELD.width + 280) - 140;
    const cy = 96 + (i % 3) * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 66, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, cy + 7, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds, far away.
  ctx.strokeStyle = 'rgba(30, 12, 4, 0.6)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i += 1) {
    const bx = ((i * 430 - world.scrollX * 0.15 + 900) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
    const by = 130 + i * 38;
    const flap = Math.sin(world.time * 3 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by);
    ctx.quadraticCurveTo(bx - 4, by - 7 - flap, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 7 - flap, bx + 12, by);
    ctx.stroke();
  }

  // Rolling hills behind the tree line.
  ctx.fillStyle = '#6b3a1e';
  ctx.beginPath();
  ctx.moveTo(0, base - 90);
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.lineTo(x, base - 90 - Math.sin((x + world.scrollX * 0.2) * 0.008) * 26);
  }
  ctx.lineTo(FIELD.width, base);
  ctx.lineTo(0, base);
  ctx.closePath();
  ctx.fill();

  drawFarmBackdrop(ctx, world);
  drawGround(ctx, world, stage);
}

/** Farmyard / barn backdrop: two rows of textured trees, farmhouse, barn,
 * fence, and decorative hay bales and pumpkins scrolling past — the playfield
 * is never an empty gradient. */
function drawFarmBackdrop(ctx, world) {
  const base = FIELD.groundY;
  // Far tree row: big autumn canopies.
  for (let i = 0; i < 10; i += 1) {
    const tx = ((i * 173 - world.scrollX * 0.22) % (FIELD.width + 220) + FIELD.width + 220) % (FIELD.width + 220) - 110;
    ctx.fillStyle = 'rgba(60, 30, 12, 0.8)';
    ctx.fillRect(tx - 6, base - 92, 12, 52);
    canopy(ctx, tx, base - 118, 52, '#7a4a1e');
  }
  // Near tree row: smaller, brighter canopies between the far ones.
  for (let i = 0; i < 8; i += 1) {
    const tx = ((i * 211 + 90 - world.scrollX * 0.35) % (FIELD.width + 260) + FIELD.width + 260) % (FIELD.width + 260) - 130;
    ctx.fillStyle = 'rgba(48, 22, 10, 0.85)';
    ctx.fillRect(tx - 5, base - 66, 10, 40);
    canopy(ctx, tx, base - 84, 36, '#8a5a1e');
  }
  // Farmhouse with a lit window, chimney and shingled roof.
  const houseX = ((980 - world.scrollX * 0.4) % (FIELD.width + 700) + FIELD.width + 700) % (FIELD.width + 700) - 350;
  ctx.fillStyle = '#5d3a1e';
  ctx.fillRect(houseX, base - 150, 190, 150);
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.moveTo(houseX - 14, base - 150);
  ctx.lineTo(houseX + 95, base - 218);
  ctx.lineTo(houseX + 204, base - 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4a28';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(houseX + 20 + i * 55, base - 196, 40, 8);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(houseX + 150, base - 232, 26, 40);
  ctx.fillStyle = 'rgba(255, 217, 122, 0.9)';
  ctx.fillRect(houseX + 28, base - 112, 28, 32);
  ctx.fillRect(houseX + 122, base - 112, 28, 32);
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 3;
  ctx.strokeRect(houseX + 28, base - 112, 28, 32);
  ctx.strokeRect(houseX + 122, base - 112, 28, 32);
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(houseX + 82, base - 96, 26, 96);
  // Red barn, further along the parallax.
  const barnX = ((420 - world.scrollX * 0.4) % (FIELD.width + 900) + FIELD.width + 900) % (FIELD.width + 900) - 450;
  ctx.fillStyle = '#8a2f1e';
  ctx.fillRect(barnX, base - 130, 150, 130);
  ctx.fillStyle = '#5d1f12';
  ctx.beginPath();
  ctx.moveTo(barnX - 10, base - 130);
  ctx.lineTo(barnX + 75, base - 180);
  ctx.lineTo(barnX + 160, base - 130);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2e3c2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(barnX + 38, base - 118);
  ctx.lineTo(barnX + 112, base - 44);
  ctx.moveTo(barnX + 112, base - 118);
  ctx.lineTo(barnX + 38, base - 44);
  ctx.stroke();
  ctx.strokeRect(barnX + 38, base - 118, 74, 74);
  // Decorative hay bales and pumpkins in the mid-ground.
  for (let i = 0; i < 4; i += 1) {
    const hx = ((i * 360 + 180 - world.scrollX * 0.6) % (FIELD.width + 300) + FIELD.width + 300) % (FIELD.width + 300) - 150;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(hx, base - 22, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, base - 22, 20, 0.3, Math.PI - 0.3);
    ctx.stroke();
    const px = ((i * 360 + 320 - world.scrollX * 0.6) % (FIELD.width + 300) + FIELD.width + 300) % (FIELD.width + 300) - 150;
    ctx.fillStyle = '#e8722a';
    ctx.beginPath();
    ctx.arc(px, base - 14, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a9a3a';
    ctx.fillRect(px - 2, base - 34, 4, 8);
  }
  // Fence posts and rails scrolling past.
  ctx.fillStyle = '#4a2f14';
  for (let x = -((world.scrollX) % 120); x < FIELD.width; x += 120) {
    ctx.fillRect(x, base - 52, 8, 52);
  }
  ctx.fillRect(0, base - 52, FIELD.width, 6);
  ctx.fillRect(0, base - 30, FIELD.width, 6);
}

/** Textured ground: speckled dirt in the farm, planks in the barn, tiles in
 * the kitchen, leaf litter in the woods. */
function drawGround(ctx, world, stage) {
  const base = FIELD.groundY;
  const groundColors = [PALETTE.groundFarm, PALETTE.groundBarn, PALETTE.groundKitchen];
  ctx.fillStyle = groundColors[stage];
  ctx.fillRect(0, base, FIELD.width, FIELD.height - base);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, base, FIELD.width, 6);
  if (stage === 2) {
    // Checkered kitchen tiles.
    for (let x = -((world.scrollX) % 80); x < FIELD.width; x += 80) {
      ctx.fillStyle = 'rgba(255, 220, 160, 0.16)';
      ctx.fillRect(x, base + 8, 40, 44);
      ctx.fillRect(x + 40, base + 52, 40, 44);
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    for (let x = -((world.scrollX) % 80); x < FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.lineTo(x, FIELD.height);
      ctx.stroke();
    }
  } else {
    // Dirt speckles + grass tufts, scrolling with the world.
    for (let i = 0; i < 90; i += 1) {
      const gx = ((i * 137 - world.scrollX) % (FIELD.width + 60) + FIELD.width + 60) % (FIELD.width + 60) - 30;
      const gy = base + 16 + hash(i * 7) * 76;
      ctx.fillStyle = hash(i * 11) > 0.5 ? 'rgba(0, 0, 0, 0.28)' : 'rgba(255, 220, 160, 0.20)';
      ctx.beginPath();
      ctx.arc(gx, gy, 2 + hash(i * 5) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = stage === 1 ? 'rgba(0, 0, 0, 0.35)' : 'rgba(20, 60, 10, 0.5)';
    ctx.lineWidth = 2;
    for (let x = -((world.scrollX) % 90); x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, base + 14);
      ctx.lineTo(x + 6, base + 26);
      ctx.moveTo(x + 10, base + 14);
      ctx.lineTo(x + 16, base + 26);
      ctx.stroke();
    }
  }
}

/** The kitchen as an interior: warm plaster wall, wainscot, brick backsplash,
 * a curtained window, a shelf of jars, and a rail of hanging skillets — each
 * one drawn as a real pan (round body, long handle, rim highlight) so the
 * wall never reads as mystery blobs. No sky, no clouds, no sun in here. */
function drawKitchenInterior(ctx, world) {
  const base = FIELD.groundY;
  const wall = ctx.createLinearGradient(0, 0, 0, base);
  wall.addColorStop(0, '#6b3a1e');
  wall.addColorStop(0.6, '#8a5a2e');
  wall.addColorStop(1, '#a87c3e');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, FIELD.width, base);
  // Brick backsplash strip along the wall.
  ctx.fillStyle = '#7a3a22';
  ctx.fillRect(0, base - 150, FIELD.width, 150);
  ctx.strokeStyle = 'rgba(242, 227, 194, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = base - 150 + row * 38;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
    for (let x = (row % 2) * 40; x < FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 38);
      ctx.stroke();
    }
  }
  // Wainscot rail.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(0, base - 156, FIELD.width, 8);
  // Window with curtains and the farm outside it, top right.
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(920, 96, 200, 140);
  ctx.fillStyle = '#2e1a4e';
  ctx.fillRect(930, 106, 180, 120);
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.arc(1010, 160, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a9a3a';
  ctx.fillRect(930, 200, 180, 26);
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(1014, 106, 10, 120);
  ctx.fillRect(930, 158, 180, 10);
  ctx.fillStyle = '#b8452c';
  ctx.beginPath();
  ctx.moveTo(912, 90);
  ctx.lineTo(948, 90);
  ctx.lineTo(940, 250);
  ctx.lineTo(916, 250);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1128, 90);
  ctx.lineTo(1092, 90);
  ctx.lineTo(1100, 250);
  ctx.lineTo(1124, 250);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(900, 246, 240, 10);
  // Shelf with jars, top left.
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(90, 150, 260, 10);
  const jarColors = ['#d2691e', '#7a9a3a', '#b8452c', '#e8a33c'];
  for (let i = 0; i < 4; i += 1) {
    const jx = 104 + i * 62;
    ctx.fillStyle = jarColors[i];
    rr(ctx, jx, 104, 44, 46, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(jx + 6, 110, 8, 34);
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(jx + 8, 96, 28, 10);
  }
  // Hanging rail with three skillets + a ladle — round pan, long handle.
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(420, 96, 300, 8);
  for (let i = 0; i < 3; i += 1) {
    const px = 470 + i * 90;
    ctx.strokeStyle = '#2a2a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px, 104);
    ctx.lineTo(px, 122);
    ctx.stroke();
    ctx.fillStyle = '#23232b';
    ctx.beginPath();
    ctx.arc(px, 152, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a8a96';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, 152, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a8a96';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, 152, 18, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#5d5d6b';
    ctx.fillRect(px - 4, 118, 8, 14);
  }
  // (Ladle removed with the rack: it read as a grey blob against the clock.)
  // Knife rack removed in v3: it collided with the farmer's chase lane and
  // read as a black monolith. The knives are already visible as obstacles
  // (with KNIFE! labels) and on the hanging rail's ladle hook — see below.
  // Wall clock, clear of the skillets.
  ctx.fillStyle = '#f2e3c2';
  ctx.beginPath();
  ctx.arc(770, 190, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(770, 190, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(770, 190);
  ctx.lineTo(770, 166);
  ctx.moveTo(770, 190);
  ctx.lineTo(788, 198);
  ctx.stroke();
  // Framed picture: a turkey, of course.
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(1120, 300, 110, 90);
  ctx.fillStyle = '#2e1a4e';
  ctx.fillRect(1128, 308, 94, 74);
  ctx.fillStyle = '#8a5230';
  ctx.beginPath();
  ctx.ellipse(1175, 352, 26, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d8aa8';
  ctx.beginPath();
  ctx.arc(1196, 330, 9, 0, Math.PI * 2);
  ctx.fill();

  drawGround(ctx, world, 2);
}

/** The pine woods: night forest, moon, fireflies, a wooden gate with a
 * "SAFE" sign and a leaf-strewn path — the escaped screen finally has trees. */
function drawWoodsBackground(ctx, world) {
  const base = FIELD.groundY;
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#0e2412');
  sky.addColorStop(0.55, '#1d4a22');
  sky.addColorStop(1, '#3a6b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Moon and stars.
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(1080, 120, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 216, 0.25)';
  ctx.beginPath();
  ctx.arc(1080, 120, 62, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 40; i += 1) {
    const sx = hash(i * 3) * FIELD.width;
    const sy = hash(i * 7) * 260;
    ctx.fillStyle = `rgba(255, 246, 216, ${0.3 + hash(i * 13) * 0.6})`;
    ctx.fillRect(sx, sy, 3, 3);
  }
  // Fireflies drifting.
  for (let i = 0; i < 14; i += 1) {
    const fx = (hash(i * 29) * FIELD.width + world.time * (12 + i * 2)) % FIELD.width;
    const fy = 200 + hash(i * 41) * 300 + Math.sin(world.time * 1.5 + i) * 14;
    ctx.fillStyle = `rgba(242, 201, 76, ${0.35 + 0.4 * Math.abs(Math.sin(world.time * 2 + i * 1.3))})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Back row of pines, then a front row framing the gate.
  for (let i = 0; i < 9; i += 1) {
    const tx = ((i * 170 - world.scrollX * 0.2) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
    pine(ctx, tx, base - 40, 300, 170);
  }
  // The gate stands right of the score panel, so its SAFE sign is never
  // covered by the panel (v3 round 1 hid it dead-centre behind the panel).
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(920, base - 260, 22, 260);
  ctx.fillRect(1060, base - 260, 22, 260);
  ctx.fillRect(908, base - 268, 186, 20);
  ctx.fillStyle = '#8a5a2e';
  rr(ctx, 926, base - 330, 150, 52, 8);
  ctx.fill();
  ctx.strokeStyle = '#f2c94c';
  ctx.lineWidth = 3;
  ctx.strokeRect(926, base - 330, 150, 52);
  text(ctx, 'THE WOODS', 1001, base - 312, 20, '#fff6e0');
  text(ctx, 'SAFE AT LAST', 1001, base - 290, 13, PALETTE.good);
  for (let i = 0; i < 6; i += 1) {
    const tx = ((i * 260 + 60 - world.scrollX * 0.35) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
    if (tx > 880 && tx < 1130) continue;
    pine(ctx, tx, base, 220, 130);
  }
  // Leaf-strewn forest floor.
  ctx.fillStyle = '#3a2e18';
  ctx.fillRect(0, base, FIELD.width, FIELD.height - base);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, base, FIELD.width, 6);
  for (let i = 0; i < 70; i += 1) {
    const gx = ((i * 149 - world.scrollX) % (FIELD.width + 60) + FIELD.width + 60) % (FIELD.width + 60) - 30;
    const gy = base + 14 + hash(i * 9) * 78;
    ctx.fillStyle = ['#d2691e', '#e8a33c', '#b8452c', '#7a9a3a'][i % 4];
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(hash(i * 5) * Math.PI);
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }
  // A dirt path to the gate.
  ctx.fillStyle = 'rgba(217, 164, 65, 0.25)';
  ctx.beginPath();
  ctx.moveTo(920, FIELD.height);
  ctx.lineTo(980, base);
  ctx.lineTo(1030, base);
  ctx.lineTo(1090, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

/** The turkey, drawn facing right, mid-stride — now with feather texture:
 * scalloped strokes on the body, lined wing feathers and eyed tail feathers. */
export function drawTurkey(ctx, turkey, time) {
  const feetY = FIELD.groundY - turkey.y;
  const x = turkey.x;
  const duck = turkey.ducking;
  const hidden = turkey.hidden;
  const blink = turkey.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const legSwing = Math.sin(turkey.runPhase) * (turkey.onGround ? 14 : 6);
  const bodyY = feetY - (duck ? 26 : 44);

  // Legs with little feet.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 26, bodyY + 22);
  ctx.lineTo(x + 26 + legSwing, feetY - 2);
  ctx.moveTo(x + 44, bodyY + 22);
  ctx.lineTo(x + 44 - legSwing, feetY - 2);
  ctx.stroke();
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.ellipse(x + 26 + legSwing, feetY - 2, 8, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 44 - legSwing, feetY - 2, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail fan: five feathers with eye spots.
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
    ctx.fillStyle = 'rgba(30, 12, 4, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 2.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body with scalloped feather strokes.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + 34, bodyY + 8, 34, duck ? 20 : 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 12, 4, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 16 + i * 12, bodyY + 14, 9, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + 22, bodyY + 18, 20, 12, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Wing with feather lines.
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + 30, bodyY + 6, 20, 10, -0.5 + Math.sin(turkey.runPhase) * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 18 + i * 8, bodyY - 2);
    ctx.lineTo(x + 16 + i * 8, bodyY + 12);
    ctx.stroke();
  }

  // Head, beak, wattle and eye.
  const headX = x + 62;
  const headY = bodyY - (duck ? 6 : 22);
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(headX - 4, headY - 5, 4, 0, Math.PI * 2);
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
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 6, headY - 4, 1, 0, Math.PI * 2);
  ctx.fill();

  if (hidden) {
    ctx.globalAlpha = 1;
    text(ctx, 'HIDDEN', x + 34, bodyY - 46, 20, PALETTE.good);
  }
  ctx.globalAlpha = 1;
}

/** The farmer, chasing from the left, pitchfork in hand — checked shirt,
 * overall straps, boots and a straw hat. */
export function drawFarmer(ctx, farmer, world) {
  const gap = farmer.gap;
  const x = world.turkey.x - gap - 40;
  if (x < -160) return;
  const feetY = FIELD.groundY;
  const swing = Math.sin(farmer.runPhase) * 16;
  const searching = farmer.mood === FARMER_SEARCH;
  const look = searching ? Math.sin(farmer.searchTimer * 2.4) * 10 : 0;

  // Boots.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.ellipse(x + 22 + swing, feetY - 4, 12, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 38 - swing, feetY - 4, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs (overalls).
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 22, feetY - 52);
  ctx.lineTo(x + 22 + swing, feetY - 6);
  ctx.moveTo(x + 38, feetY - 52);
  ctx.lineTo(x + 38 - swing, feetY - 6);
  ctx.stroke();
  // Body: checked shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  rr(ctx, x + 8, feetY - 108, 52, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 8, feetY - 88);
  ctx.lineTo(x + 60, feetY - 88);
  ctx.moveTo(x + 8, feetY - 68);
  ctx.lineTo(x + 60, feetY - 68);
  ctx.moveTo(x + 34, feetY - 108);
  ctx.lineTo(x + 34, feetY - 50);
  ctx.stroke();
  // Overall straps and bib.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 16, feetY - 108, 8, 42);
  ctx.fillRect(x + 44, feetY - 108, 8, 42);
  ctx.fillRect(x + 8, feetY - 66, 52, 16);
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(x + 20, feetY - 100, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 48, feetY - 100, 2.5, 0, Math.PI * 2);
  ctx.fill();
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
  // Head with straw hat, looking toward the turkey.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 36 + look, feetY - 122, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 36 + look, feetY - 134, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 20 + look, feetY - 154, 32, 22);
  ctx.strokeStyle = '#8a6a1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x + 36 + look, feetY - 134, 28, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.arc(x + 42 + look, feetY - 124, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Angry brow and moustache.
  ctx.strokeStyle = '#14100c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 36 + look, feetY - 130);
  ctx.lineTo(x + 48 + look, feetY - 127);
  ctx.stroke();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 38 + look, feetY - 114);
  ctx.lineTo(x + 50 + look, feetY - 114);
  ctx.stroke();

  if (farmer.mood === FARMER_LUNGE) {
    text(ctx, 'RUN!', x + 36, feetY - 180, 26, PALETTE.danger);
  } else if (searching) {
    text(ctx, '...where did it go?', x + 36, feetY - 180, 18, PALETTE.muted);
  }
}

function drawCage(ctx, o) {
  const base = FIELD.groundY;
  // A wooden crate with bars and a padlock: a turkey waits inside.
  ctx.fillStyle = '#6b4423';
  rr(ctx, o.x, base - o.height, o.width, o.height, 6);
  ctx.fill();
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x, base - o.height + 14);
  ctx.lineTo(o.x + o.width, base - o.height + 14);
  ctx.stroke();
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
  // Padlock on the front.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2, base - 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2, base - 34, 6, Math.PI, 0);
  ctx.stroke();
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
  // Weathered planks with grain lines and nails.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(o.x, base - o.height, 8, o.height);
  ctx.fillRect(o.x + o.width - 8, base - o.height, 8, o.height);
  ctx.fillRect(o.x, base - o.height, o.width, 9);
  ctx.fillRect(o.x, base - o.height + 24, o.width, 9);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(o.x + 4, base - o.height + 4);
  ctx.lineTo(o.x + o.width - 4, base - o.height + 4);
  ctx.moveTo(o.x + 4, base - o.height + 28);
  ctx.lineTo(o.x + o.width - 4, base - o.height + 28);
  ctx.stroke();
  ctx.fillStyle = '#2a1a0c';
  ctx.beginPath();
  ctx.arc(o.x + 4, base - o.height + 4, 1.6, 0, Math.PI * 2);
  ctx.arc(o.x + o.width - 4, base - o.height + 4, 1.6, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.ellipse(-10, -10, 8, 5, -0.6, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.fillStyle = 'rgba(255, 246, 224, 0.4)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2 - 34, base - 8, 10, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(o.x + o.width / 2 + 10, base - 9, 7, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.x > 40 && o.x + o.width < FIELD.width - 40) text(ctx, 'MUD! SLOW!', o.x + o.width / 2, base - 34, 15, '#d8c49a');
}

function drawHay(ctx, o) {
  const base = FIELD.groundY;
  // A bale of straw: golden ellipse with many straw strokes.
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
  ctx.strokeStyle = 'rgba(255, 236, 160, 0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i += 1) {
    const sx = o.x + 12 + i * 14;
    ctx.beginPath();
    ctx.moveTo(sx, base - o.height + 18);
    ctx.lineTo(sx + 6, base - o.height + 30);
    ctx.stroke();
  }
  if (o.x > 60 && o.x + o.width < FIELD.width - 60) text(ctx, 'HIDE: hold ↓', o.x + o.width / 2, base - o.height - 16, 14, PALETTE.muted);
}

function drawKnife(ctx, o, time) {
  // A big carving knife, impossible to miss: silver blade with a glint, dark
  // handle with rivets, a red danger ring, and — while it falls — motion
  // streaks, a warning triangle and its shadow on the ground below.
  const cx = o.x + o.width / 2;
  const cy = o.y + o.height / 2;
  if (!o.landed) {
    // Shadow where it will land.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(cx, FIELD.groundY - 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warning triangle above the falling blade.
    const wy = Math.max(96, o.y - 56);
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.moveTo(cx, wy - 16);
    ctx.lineTo(cx + 15, wy + 10);
    ctx.lineTo(cx - 15, wy + 10);
    ctx.closePath();
    ctx.fill();
    text(ctx, '!', cx, wy - 1, 18, '#ffffff');
    // Motion streaks.
    ctx.strokeStyle = 'rgba(223, 229, 236, 0.5)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 12, o.y - 34);
      ctx.lineTo(cx + i * 12, o.y - 8);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.landed ? 0 : Math.sin(time * 3 + o.x) * 0.12);
  // Red danger halo behind the blade.
  ctx.fillStyle = 'rgba(255, 90, 78, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, o.height / 2 + 8, 0, Math.PI * 2);
  ctx.fill();
  // Blade: long, pointed, with a bright glint down its middle.
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-9, -o.height / 2);
  ctx.lineTo(9, -o.height / 2);
  ctx.lineTo(0, o.height / 2 - 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa3ad';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -o.height / 2 + 6);
  ctx.lineTo(0, o.height / 2 - 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-4, -o.height / 2 + 8);
  ctx.lineTo(-4, o.height / 2 - 34);
  ctx.stroke();
  // Handle with two rivets.
  ctx.fillStyle = PALETTE.knifeHandle;
  rr(ctx, -9, o.height / 2 - 24, 18, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(0, o.height / 2 - 16, 2.2, 0, Math.PI * 2);
  ctx.arc(0, o.height / 2 - 6, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (o.landed) {
    text(ctx, 'KNIFE!', cx, o.y - 22, 15, PALETTE.danger);
  }
}

function drawOven(ctx, o, time) {
  const base = FIELD.groundY;
  // A real oven: hot glow spilling onto the floor, an open door with fire
  // inside, tall flames licking out of the top, control knobs, a thermometer
  // and a "HOT!" sign — nobody mistakes this box for furniture.
  const flicker = 0.75 + Math.sin(time * 11 + o.x) * 0.25;
  // Heat glow on the floor and wall behind it.
  const glow = ctx.createRadialGradient(o.x + o.width / 2, base - o.height / 2, 10, o.x + o.width / 2, base - o.height / 2, 190);
  glow.addColorStop(0, `rgba(242, 120, 30, ${0.35 * flicker})`);
  glow.addColorStop(1, 'rgba(242, 120, 30, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(o.x - 120, base - o.height - 120, o.width + 240, o.height + 160);
  // Body.
  ctx.fillStyle = PALETTE.ovenBody;
  rr(ctx, o.x, base - o.height, o.width, o.height, 10);
  ctx.fill();
  ctx.strokeStyle = '#1e1e26';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Control panel: knobs + red HOT lamp.
  ctx.fillStyle = '#2a2a33';
  rr(ctx, o.x + 12, base - o.height + 8, o.width - 24, 22, 5);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.arc(o.x + 30 + i * 34, base - o.height + 19, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14100c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x + 30 + i * 34, base - o.height + 19);
    ctx.lineTo(o.x + 30 + i * 34 + 4, base - o.height + 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(o.x + o.width - 26, base - o.height + 19, 5, 0, Math.PI * 2);
  ctx.fill();
  // Door window: bright fire inside.
  ctx.fillStyle = '#1e1e26';
  rr(ctx, o.x + 18, base - o.height + 40, o.width - 36, 58, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(242, 201, 76, ${flicker})`;
  ctx.fillRect(o.x + 24, base - o.height + 46, o.width - 48, 46);
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.moveTo(o.x + 30, base - o.height + 90);
  ctx.lineTo(o.x + o.width - 30, base - o.height + 90);
  ctx.lineTo(o.x + o.width / 2, base - o.height + 72);
  ctx.closePath();
  ctx.fill();
  // A turkey leg roasting on the rack — the stakes, literally.
  ctx.fillStyle = '#8a5230';
  ctx.beginPath();
  ctx.ellipse(o.x + o.width / 2, base - o.height + 62, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f0e1';
  ctx.beginPath();
  ctx.arc(o.x + o.width / 2 + 22, base - o.height + 62, 4, 0, Math.PI * 2);
  ctx.fill();
  // Door handle.
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(o.x + 18, base - o.height + 106);
  ctx.lineTo(o.x + o.width - 18, base - o.height + 106);
  ctx.stroke();
  // Tall flames licking out of the top: jump over THESE.
  for (let i = 0; i < 4; i += 1) {
    const fx = o.x + 22 + i * 34;
    const fh = 40 + Math.sin(time * 9 + i * 2.1) * 14;
    ctx.fillStyle = PALETTE.ovenFire[i % 3];
    ctx.beginPath();
    ctx.moveTo(fx - 13, base - o.height + 4);
    ctx.quadraticCurveTo(fx - 6, base - o.height - fh * 0.6, fx, base - o.height - fh);
    ctx.quadraticCurveTo(fx + 6, base - o.height - fh * 0.6, fx + 13, base - o.height + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Thermometer on the side.
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(o.x + o.width - 6, base - o.height - 34, 12, 30);
  ctx.fillStyle = '#d63c1e';
  ctx.fillRect(o.x + o.width - 2, base - o.height - 20, 4, 16);
  text(ctx, 'HOT OVEN — JUMP IT!', o.x + o.width / 2, base - o.height - 58, 18, PALETTE.danger);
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
      // Corn cob with kernel rows and a husk.
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(p.x, y, 12, 17, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(p.x - 6 + i * 6, y - 12);
        ctx.lineTo(p.x - 6 + i * 6, y + 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a9a3a';
      ctx.beginPath();
      ctx.moveTo(p.x - 8, y + 10);
      ctx.lineTo(p.x + 8, y + 10);
      ctx.lineTo(p.x, y + 26);
      ctx.closePath();
      ctx.fill();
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
  // Kitchen embers rising from the oven's heat.
  if (world.stageIndex === 2) {
    for (let i = 0; i < 12; i += 1) {
      const ex = (hash(i * 17) * FIELD.width + world.time * 8) % FIELD.width;
      const ey = FIELD.groundY - ((world.time * (20 + i * 3) + i * 53) % 480);
      ctx.fillStyle = `rgba(242, 140, 40, ${0.25 + 0.3 * Math.abs(Math.sin(world.time + i))})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 + hash(i * 23) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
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

/** The in-play HUD: score, distance, stage, lives, dash and the farmer meter.
 * A fresh profile has no best score yet, so it says FIRST RUN instead of
 * printing a meaningless BEST 0. */
export function drawHUD(ctx, world, best) {
  panel(ctx, 16, 14, 620, 64);
  text(ctx, `SCORE ${Math.floor(world.score)}`, 36, 34, 24, PALETTE.text, 'left');
  if (best > 0) text(ctx, `BEST ${best}`, 36, 62, 15, PALETTE.muted, 'left');
  else text(ctx, 'FIRST RUN — GOOD LUCK!', 36, 62, 15, PALETTE.good, 'left');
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
  // Side dressing so the title bands are not empty: a pumpkin pile on the
  // left, corn stalks and a fence on the right, a hay bale behind the panel.
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.arc(120, 470, 34, 0, Math.PI * 2);
  ctx.arc(168, 486, 26, 0, Math.PI * 2);
  ctx.arc(88, 492, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a9a3a';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(1140 + i * 26, 380, 8, 110);
    ctx.beginPath();
    ctx.ellipse(1144 + i * 26, 380, 16, 26, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(1180, 560, 52, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  text(ctx, 'TURKEY RUN', FIELD.width / 2, 140, 92, PALETTE.text);
  text(ctx, 'Escape Thanksgiving!', FIELD.width / 2, 208, 34, PALETTE.panelEdge);
  text(ctx, 'The farmer is coming. The oven is hot. Run, little turkey, run.', FIELD.width / 2, 248, 20, PALETTE.muted);
  // Feature badge strip: what the game actually contains, at a glance.
  panel(ctx, FIELD.width / 2 - 360, 272, 720, 34);
  text(ctx, '3 ZONES  •  5 TURKEYS TO RESCUE  •  1200 m  •  OVEN & KNIVES  •  HIDE & DASH', FIELD.width / 2, 290, 16, PALETTE.panelEdge);

  // A big turkey portrait, drawn by the same turkey artist, scaled up.
  ctx.save();
  ctx.translate(FIELD.width / 2 - 130, 330);
  ctx.scale(2.1, 2.1);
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
    ctx.fillStyle = 'rgba(30, 12, 4, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(34, 46, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 12, 4, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(18 + i * 12, 52, 9, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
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
  // (No stray caption here: round 1's "HE IS RIGHT BEHIND YOU…" floated
  // mid-air over the farmhouse and read as a glitch.)

  panel(ctx, FIELD.width / 2 - 330, 520, 660, 116);
  text(ctx, 'HOW TO PLAY', FIELD.width / 2, 542, 18, PALETTE.panelEdge);
  text(ctx, 'SPACE / ↑  jump fences, pumpkins, knives & the oven', FIELD.width / 2, 568, 17, PALETTE.text);
  text(ctx, '↓  hide in a hay bale when the farmer is close  •  SHIFT  dash away', FIELD.width / 2, 592, 17, PALETTE.text);
  text(ctx, 'Run through a cage to free a turkey — it joins your flock!', FIELD.width / 2, 616, 17, PALETTE.good);
  text(ctx, 'Collect corn & pie. Free the flock. Reach the forest gate at 1200 m!', FIELD.width / 2, 652, 17, PALETTE.text);
  text(ctx, '▶  CLICK or press ENTER to start', FIELD.width / 2, 688, 24, PALETTE.good);
  if (best > 0) text(ctx, `Best score: ${best}`, FIELD.width / 2, 96, 20, PALETTE.muted);
}

export function drawEnd(ctx, world, best, escaped) {
  ctx.fillStyle = escaped ? 'rgba(10, 30, 12, 0.45)' : 'rgba(50, 8, 4, 0.55)';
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
  drawBackground(ctx, world, screen);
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
