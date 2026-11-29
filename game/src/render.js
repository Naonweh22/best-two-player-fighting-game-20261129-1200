// Ember Clash — render.js
// Every pixel the game draws: the dusk arena, the two fighters (drawn as
// distinct vector silhouettes — Ember bulky with flame hair, Tide tall and lean
// with a headband), health bars, timer, sparks, banners and menu screens.

import { ARENA } from './config.js';
import { FIGHTER_STATES } from './fighter.js';

export class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.25;
    this.life--;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function spawnHitSparks(particles, x, y, colors, count, big) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (big ? 7 : 4.5) * (0.4 + Math.random() * 0.8);
    particles.push(new Particle(
      x, y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 1.5,
      colors[i % colors.length],
      big ? 5 + Math.random() * 4 : 3 + Math.random() * 3,
      big ? 22 : 14,
    ));
  }
}

export function spawnBlockSparks(particles, x, y) {
  for (let i = 0; i < 8; i++) {
    particles.push(new Particle(x, y, (Math.random() - 0.5) * 5, -Math.random() * 4, '#9fd8ff', 2.5, 10));
  }
}

export function drawBackground(ctx) {
  // Dusk sky over a stone arena.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#5b2350');
  sky.addColorStop(0.7, '#c65a2e');
  sky.addColorStop(1, '#2a1a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Setting sun, kept to the right so the fighters read against dark sky.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(1060, 430, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.arc(1060, 430, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const [cx, cy, w] of [[220, 120, 220], [900, 90, 260], [1050, 170, 180]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant pillars.
  ctx.fillStyle = '#241533';
  for (const px of [90, 260, 1020, 1190]) {
    ctx.fillRect(px, 300, 46, 320);
    ctx.fillRect(px - 8, 288, 62, 18);
  }

  // Stone floor.
  const floor = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  floor.addColorStop(0, '#4a3a52');
  floor.addColorStop(1, '#241a2b');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = '#ffcf7d';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 160, ARENA.floorY + 4);
    ctx.lineTo(i * 160 - 40, ARENA.height);
    ctx.stroke();
  }

  // Torches flanking the arena.
  for (const tx of [130, 1150]) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(tx - 4, 520, 8, 100);
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.arc(tx, 508, 14 + Math.sin(Date.now() / 180 + tx) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(tx, 512, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHealthBar(ctx, x, y, w, health, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x, y, w, 20);
  const pct = Math.max(0, health) / 100;
  ctx.fillStyle = health > 30 ? color : '#ff3b30';
  const fillW = w * pct;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, 20);
  else ctx.fillRect(x, y, fillW, 20);
  // Damage ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i - 1, y, 2, 20);
}

function drawMeterBar(ctx, x, y, w, meter, color, flip, ready) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = ready ? '#ffd23f' : color;
  const fillW = w * (meter / 100);
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, 8);
  else ctx.fillRect(x, y, fillW, 8);
  if (ready) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 11px system-ui, sans-serif';
    // P1's meter sits left: label goes right of it. P2's sits right: label left of it.
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x - 8 : x + w + 8, y + 9);
  }
}

function drawRoundPips(ctx, cx, y, wins, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx - 14 + i * 28, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHud(ctx, p1, p2, timer, round) {
  drawHealthBar(ctx, 40, 26, 480, p1.health, p1.def.body, false);
  drawHealthBar(ctx, 760, 26, 480, p2.health, p2.def.body, true);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 40, 72);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 72);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.title, 40, 90);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.title, 1240, 90);

  drawMeterBar(ctx, 40, 98, 220, p1.meter, p1.def.accent, false, p1.meter >= 100);
  drawMeterBar(ctx, 1020, 98, 220, p2.meter, p2.def.accent, true, p2.meter >= 100);

  // Timer + round in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(640, 46, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 57);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`ROUND ${round}`, 640, 100);
  drawRoundPips(ctx, 560, 46, p1.roundsWon, p1.def.accent);
  drawRoundPips(ctx, 720, 46, p2.roundsWon, p2.def.accent);
}

// --- Fighters ---------------------------------------------------------------

function drawFighterShadow(ctx, f) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(f.x, ARENA.floorY + 8, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawEmber(ctx, f) {
  const d = f.def;
  const s = f.facing;
  const crouch = f.crouching ? 0.68 : 1;
  const h = f.height * crouch;
  const bob = f.state === FIGHTER_STATES.WALK ? Math.sin(f.walkCycle) * 3 : Math.sin(Date.now() / 300) * 1.5;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(s, 1);
  if (f.flashFrame > 0) ctx.globalAlpha = 0.55;
  // Back leg, torso, front leg — bulky brawler silhouette.
  ctx.fillStyle = d.bodyDark;
  ctx.fillRect(-26, -h * 0.45, 18, h * 0.45);
  ctx.fillStyle = d.body;
  ctx.fillRect(-24, -h, 48, h * 0.62);
  ctx.fillStyle = d.bodyDark;
  ctx.fillRect(6, -h * 0.45, 18, h * 0.45);
  // Belt and chest trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-24, -h * 0.42, 48, 7);
  ctx.fillStyle = d.accent;
  ctx.fillRect(-6, -h * 0.42, 12, 7);
  // Head with flame hair.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, -h - 16 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.hair;
  ctx.beginPath();
  ctx.moveTo(-14, -h - 18 + bob);
  ctx.lineTo(-2, -h - 44 + bob);
  ctx.lineTo(8, -h - 34 + bob);
  ctx.lineTo(16, -h - 46 + bob);
  ctx.lineTo(22, -h - 20 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(12, -h - 20 + bob, 4, 4);
  // Arms: guard pose, or extended for the attack in progress.
  const attacking = f.state === FIGHTER_STATES.ATTACK;
  ctx.fillStyle = d.skin;
  if (attacking && f.currentMove === 'kick') {
    // Kick leg extended.
    ctx.fillStyle = d.bodyDark;
    ctx.fillRect(10, -h * 0.42, 92, 15);
    ctx.fillStyle = d.trim;
    ctx.fillRect(96, -h * 0.44, 16, 19);
    ctx.fillStyle = d.skin;
    ctx.fillRect(-28, -h * 0.78, 16, 34);
  } else {
    // Punching arm grows out of the shoulder, so it never floats detached.
    const reach = attacking && f.currentMove === 'jab' ? 66 : attacking && f.currentMove === 'special' ? 96 : 0;
    ctx.fillRect(8, -h * 0.82, 26 + reach, 15);
    ctx.fillStyle = d.trim;
    if (reach > 0) ctx.fillRect(8 + 26 + reach - 12, -h * 0.84, 14, 19);
    ctx.fillStyle = d.body;
    ctx.fillRect(-30, -h * 0.78, 16, 34);
  }
  if (f.state === FIGHTER_STATES.BLOCK) {
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(34, -h * 0.6, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  if (f.state === FIGHTER_STATES.KO) {
    ctx.rotate(0.001);
  }
  ctx.restore();
}

function drawTide(ctx, f) {
  const d = f.def;
  const s = f.facing;
  const crouch = f.crouching ? 0.68 : 1;
  const h = f.height * crouch;
  const bob = f.state === FIGHTER_STATES.WALK ? Math.sin(f.walkCycle) * 3 : Math.sin(Date.now() / 300 + 2) * 1.5;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(s, 1);
  if (f.flashFrame > 0) ctx.globalAlpha = 0.55;
  // Tall lean striker: long legs, slim torso, headband tails.
  ctx.fillStyle = d.bodyDark;
  ctx.fillRect(-18, -h * 0.5, 12, h * 0.5);
  ctx.fillRect(6, -h * 0.5, 12, h * 0.5);
  ctx.fillStyle = d.body;
  ctx.fillRect(-20, -h, 40, h * 0.55);
  ctx.fillStyle = d.trim;
  ctx.fillRect(-20, -h * 0.5, 40, 6);
  // Headband with flowing tails.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(2, -h - 15 + bob, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.fillRect(-13, -h - 26 + bob, 30, 6);
  const wave = Math.sin(Date.now() / 160) * 4;
  ctx.beginPath();
  ctx.moveTo(-12, -h - 22 + bob);
  ctx.lineTo(-44, -h - 12 + bob + wave);
  ctx.lineTo(-40, -h - 4 + bob + wave);
  ctx.lineTo(-12, -h - 14 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(10, -h - 19 + bob, 4, 4);
  // Arms: long reach, extended on attack.
  const attacking = f.state === FIGHTER_STATES.ATTACK;
  ctx.fillStyle = d.skin;
  if (attacking && f.currentMove === 'kick') {
    ctx.fillStyle = d.bodyDark;
    ctx.fillRect(8, -h * 0.45, 100, 13);
    ctx.fillStyle = d.trim;
    ctx.fillRect(102, -h * 0.47, 15, 17);
    ctx.fillStyle = d.skin;
    ctx.fillRect(-26, -h * 0.8, 13, 32);
  } else {
    // Punching arm grows out of the shoulder, so it never floats detached.
    const reach = attacking && f.currentMove === 'jab' ? 72 : attacking && f.currentMove === 'special' ? 104 : 0;
    ctx.fillRect(4, -h * 0.84, 24 + reach, 12);
    ctx.fillStyle = d.trim;
    if (reach > 0) ctx.fillRect(4 + 24 + reach - 11, -h * 0.86, 13, 16);
    ctx.fillStyle = d.body;
    ctx.fillRect(-28, -h * 0.8, 13, 32);
  }
  if (f.state === FIGHTER_STATES.BLOCK) {
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(32, -h * 0.6, 32, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFighter(ctx, f) {
  drawFighterShadow(ctx, f);
  // A soft dark glow behind each fighter so the silhouette reads against the sky.
  // A radial gradient fades to transparent, so no hard edge shows.
  ctx.save();
  const halo = ctx.createRadialGradient(f.x, f.y - f.height * 0.45, 10, f.x, f.y - f.height * 0.45, 110);
  halo.addColorStop(0, 'rgba(16,6,28,0.42)');
  halo.addColorStop(1, 'rgba(16,6,28,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(f.x - 110, f.y - f.height - 40, 220, f.height + 90);
  ctx.restore();
  if (f.state === FIGHTER_STATES.KO) {
    // Fallen fighter lies on the floor.
    ctx.save();
    ctx.translate(f.x, ARENA.floorY - 14);
    ctx.rotate(f.facing * -Math.PI / 2.15);
    ctx.scale(f.facing, 1);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = f.def.body;
    ctx.fillRect(-70, -16, 140, 32);
    ctx.fillStyle = f.def.skin;
    ctx.beginPath();
    ctx.arc(78, -4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (f.def.id === 'ember') drawEmber(ctx, f);
  else drawTide(ctx, f);
  // Special aura while the special is active.
  if (f.state === FIGHTER_STATES.ATTACK && f.currentMove === 'special') {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = f.def.accent;
    ctx.beginPath();
    ctx.arc(f.x, f.y - f.height / 2, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) p.draw(ctx);
}

export function drawBanner(ctx, text, subtext, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 250, ARENA.width, 150);
  ctx.fillStyle = color;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 330);
  if (subtext) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(subtext, 640, 375);
  }
  ctx.restore();
}

export function drawButton(ctx, button) {
  ctx.save();
  ctx.fillStyle = button.hover ? '#ffd23f' : '#e8491d';
  ctx.fillRect(button.x, button.y, button.w, button.h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.strokeRect(button.x, button.y, button.w, button.h);
  ctx.fillStyle = button.hover ? '#1b1035' : '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 9);
  ctx.restore();
}

export function drawTitleScreen(ctx, buttons, showHowTo) {
  drawBackground(ctx);
  ctx.fillStyle = 'rgba(10,5,25,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('EMBER CLASH', 640, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('A two-player fighting game — best of 3 rounds', 640, 220);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Ember, the furnace brawler, meets Tide, the current striker.', 640, 256);
  for (const b of buttons) drawButton(ctx, b);
  if (showHowTo) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(240, 400, 800, 250);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 400, 800, 250);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', 640, 436);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = '#e8e8e8';
    ctx.fillText('Player 1 — A/D move · W jump · S block/crouch · F jab · G kick · H special', 640, 472);
    ctx.fillText('Player 2 — ←/→ move · ↑ jump · ↓ block/crouch · J jab · K kick · L special', 640, 502);
    ctx.fillText('Jab is fast and short. Kick reaches further but recovers slowly.', 640, 538);
    ctx.fillText('Special needs a full meter — it lunges far and hits hard. Block cuts damage to 1.', 640, 568);
    ctx.fillText('Win 2 rounds to take the match. P pauses. Click START FIGHT to begin.', 640, 604);
  } else {
    ctx.fillStyle = '#fff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H special', 640, 470);
    ctx.fillText('P2: Arrows move/jump/block · J jab · K kick · L special', 640, 500);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('First to win 2 rounds takes the match — read your opponent!', 640, 548);
  }
}

export function drawWinnerScreen(ctx, winner, loser, rematchButton) {
  drawBackground(ctx);
  ctx.fillStyle = 'rgba(10,5,25,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} WINS!`, 640, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} takes the match ${winner.roundsWon} — ${loser.roundsWon}`, 640, 260);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`${loser.def.name} fought well — rematch and settle it again.`, 640, 296);
  drawButton(ctx, rematchButton);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press Enter or click REMATCH to fight again', 640, 560);
}

export function drawPauseOverlay(ctx, resumeButton) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 300);
  drawButton(ctx, resumeButton);
}
