// Ember Clash — main.js
// The game loop and match flow: title screen, best-of-3 rounds, KO banners,
// winner screen, pause, and the ?shot= hook that stages deterministic scenes
// for screenshots (title / fight / special / winner).

import { ARENA, FIGHTER_DEFS } from './config.js';
import { KeyboardInput, PLAYER_KEYS, readPlayerIntent, CanvasButton, canvasMousePosition } from './input.js';
import { Fighter, FIGHTER_STATES } from './fighter.js';
import { resolveRoundHits } from './moves.js';
import { SoundBank } from './audio.js';
import {
  Particle,
  spawnHitSparks,
  spawnBlockSparks,
  drawBackground,
  drawHud,
  drawFighter,
  drawParticles,
  drawBanner,
  drawTitleScreen,
  drawWinnerScreen,
  drawPauseOverlay,
  drawButton,
} from './render.js';
import { HITSPARK_COLORS } from './config.js';

const SCREENS = {
  TITLE: 'title',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  WINNER: 'winner',
  PAUSED: 'paused',
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function fitCanvas() {
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
}

fitCanvas();

const input = new KeyboardInput();
const sounds = new SoundBank();
const particles = [];

const player1 = new Fighter(FIGHTER_DEFS.ember, 420, 1);
const player2 = new Fighter(FIGHTER_DEFS.tide, 860, -1);

let screen = SCREENS.TITLE;
let screenBeforePause = SCREENS.FIGHT;
let round = 1;
let timerFrames = ARENA.roundTime * 60;
let hitStopFrames = 0;
let shakeFrames = 0;
let banner = null;
let bannerFrames = 0;
let roundEndFrames = 0;
let roundWinner = null;
let showHowTo = false;
let fightStartedAt = 0;

const startButton = new CanvasButton(440, 300, 400, 64, 'START FIGHT', startMatch);
const howToButton = new CanvasButton(440, 380, 400, 64, 'HOW TO PLAY', toggleHowTo);
const rematchButton = new CanvasButton(440, 460, 400, 64, 'REMATCH', startMatch);
const resumeButton = new CanvasButton(440, 340, 400, 64, 'RESUME', resumeGame);
const pauseButton = new CanvasButton(1208, 120, 56, 36, 'II', pauseGame);

function titleButtons() {
  return [startButton, howToButton];
}

function startMatch() {
  sounds.ensure();
  sounds.startMusic();
  sounds.playRoundStart();
  player1.roundsWon = 0;
  player2.roundsWon = 0;
  round = 1;
  startRound();
}

function startRound() {
  player1.reset(420, 1);
  player2.reset(860, -1);
  particles.length = 0;
  timerFrames = ARENA.roundTime * 60;
  hitStopFrames = 0;
  shakeFrames = 0;
  banner = { text: `ROUND ${round}`, sub: 'FIGHT!', color: '#ffd23f' };
  bannerFrames = 90;
  roundWinner = null;
  screen = SCREENS.FIGHT;
  fightStartedAt = performance.now();
  announce(`${player1.def.name} versus ${player2.def.name}, round ${round}.`);
}

function endRound(winner, loser, reason) {
  winner.roundsWon++;
  roundWinner = winner;
  screen = SCREENS.ROUND_END;
  roundEndFrames = 0;
  banner = { text: reason === 'time' ? 'TIME UP' : 'K.O.!', sub: `${winner.def.name} takes round ${round}`, color: '#ff3b30' };
  bannerFrames = 140;
  sounds.playKo();
  announce(`${winner.def.name} wins round ${round} by ${reason === 'time' ? 'time' : 'knockout'}.`);
}

function finishMatchIfNeeded() {
  if (player1.roundsWon >= ARENA.roundsToWin || player2.roundsWon >= ARENA.roundsToWin) {
    const winner = player1.roundsWon > player2.roundsWon ? player1 : player2;
    const loser = winner === player1 ? player2 : player1;
    winner.state = FIGHTER_STATES.WIN;
    screen = SCREENS.WINNER;
    announce(`${winner.def.name} wins the match ${winner.roundsWon} to ${loser.roundsWon}.`);
    return true;
  }
  round++;
  startRound();
  return false;
}

function pauseGame() {
  if (screen !== SCREENS.FIGHT) return;
  screenBeforePause = SCREENS.FIGHT;
  screen = SCREENS.PAUSED;
}

function resumeGame() {
  screen = screenBeforePause;
}

function toggleHowTo() {
  showHowTo = !showHowTo;
  sounds.ensure();
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function onHitEvent(hit) {
  hitStopFrames = hit.blocked ? 2 : (hit.move === 'special' ? 9 : hit.move === 'kick' ? 6 : 4);
  shakeFrames = hit.blocked ? 2 : hit.move === 'special' ? 10 : 5;
  if (hit.blocked) {
    spawnBlockSparks(particles, hit.x, hit.y);
    sounds.playBlock();
  } else {
    spawnHitSparks(particles, hit.x, hit.y, HITSPARK_COLORS, hit.move === 'special' ? 26 : 14, hit.move === 'special');
    sounds.playHit();
  }
}

function updateFight() {
  if (bannerFrames > 0) {
    bannerFrames--;
    if (bannerFrames === 0) banner = null;
  }
  if (hitStopFrames > 0) {
    hitStopFrames--;
    return;
  }
  if (shakeFrames > 0) shakeFrames--;

  const intent1 = readPlayerIntent(input, PLAYER_KEYS.p1);
  const intent2 = readPlayerIntent(input, PLAYER_KEYS.p2);
  if (intent1.jump) sounds.playJump();
  if (intent2.jump) sounds.playJump();
  if (intent1.jab) sounds.playJab();
  if (intent2.jab) sounds.playJab();
  if (intent1.kick || intent2.kick) sounds.playKick();
  if (intent1.special || intent2.special) sounds.playSpecial();

  player1.update(intent1, player2);
  player2.update(intent2, player1);
  resolveRoundHits(player1, player2, onHitEvent);

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].life <= 0) particles.splice(i, 1);
  }

  // Round timer only ticks once the opening banner clears.
  if (banner === null && timerFrames > 0) timerFrames--;
  if (timerFrames <= 0) {
    const winner = player1.health >= player2.health ? player1 : player2;
    const loser = winner === player1 ? player2 : player1;
    endRound(winner, loser, 'time');
    return;
  }
  if (player1.health <= 0 && player2.health <= 0) {
    endRound(player1.health >= player2.health ? player1 : player2, player2, 'ko');
  } else if (player1.health <= 0) {
    endRound(player2, player1, 'ko');
  } else if (player2.health <= 0) {
    endRound(player1, player2, 'ko');
  }
}

function updateRoundEnd() {
  roundEndFrames++;
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
  if (bannerFrames > 0) bannerFrames--;
  if (roundEndFrames > 150) finishMatchIfNeeded();
}

function draw() {
  ctx.save();
  if (shakeFrames > 0) {
    ctx.translate((Math.random() - 0.5) * shakeFrames, (Math.random() - 0.5) * shakeFrames);
  }
  if (screen === SCREENS.TITLE) {
    drawTitleScreen(ctx, titleButtons(), showHowTo);
  } else if (screen === SCREENS.WINNER) {
    drawWinnerScreen(ctx, player1.roundsWon > player2.roundsWon ? player1 : player2, player1.roundsWon > player2.roundsWon ? player2 : player1, rematchButton);
  } else {
    // Fight, round-end and pause all draw the arena behind them.
    drawBackground(ctx);
    drawHud(ctx, player1, player2, timerFrames / 60, round);
    drawFighter(ctx, player2);
    drawFighter(ctx, player1);
    drawParticles(ctx, particles);
    if (banner) drawBanner(ctx, banner.text, banner.sub, banner.color);
    if (screen === SCREENS.PAUSED) drawPauseOverlay(ctx, resumeButton);
    else drawButton(ctx, pauseButton);
  }
  ctx.restore();
}

function frame() {
  if (!freezeScene) {
    if (screen === SCREENS.FIGHT) updateFight();
    else if (screen === SCREENS.ROUND_END) updateRoundEnd();
  }

  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    if (screen === SCREENS.FIGHT) pauseGame();
    else if (screen === SCREENS.PAUSED) resumeGame();
  }
  if (screen === SCREENS.TITLE && input.wasPressed('Enter')) startMatch();
  if (screen === SCREENS.WINNER && input.wasPressed('Enter')) startMatch();
  if (input.wasPressed('KeyM')) sounds.toggleMute();

  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', (event) => {
  sounds.ensure();
  const pos = canvasMousePosition(canvas, event);
  if (screen === SCREENS.TITLE) {
    for (const b of titleButtons()) if (b.handleClick(pos.x, pos.y)) return;
  } else if (screen === SCREENS.WINNER) {
    rematchButton.handleClick(pos.x, pos.y);
  } else if (screen === SCREENS.PAUSED) {
    resumeButton.handleClick(pos.x, pos.y);
  } else if (screen === SCREENS.FIGHT) {
    pauseButton.handleClick(pos.x, pos.y);
  }
});

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasMousePosition(canvas, event);
  for (const b of [...titleButtons(), rematchButton, resumeButton, pauseButton]) b.handleHover(pos.x, pos.y);
});

// --- Screenshot staging -----------------------------------------------------
// ?shot=title | fight | special | winner sets up a deterministic scene so the
// entry's screenshots are real renders of this game's own code.

// Staged screenshot scenes are frozen, so sparks spawned at one point would
// sit in a single dot: step them forward a few frames to spread them out.
function spreadStagedSparks() {
  for (let step = 0; step < 9; step++) {
    for (const p of particles) p.update();
  }
}

function stageShot(shot) {
  if (shot === 'fight') {
    startMatch();
    player1.x = 560;
    player2.x = 700;
    player1.health = 72;
    player2.health = 64;
    player1.meter = 55;
    player2.meter = 80;
    player1.facing = 1;
    player2.facing = -1;
    player1.state = FIGHTER_STATES.WALK;
    player2.state = FIGHTER_STATES.WALK;
    timerFrames = 42 * 60;
    banner = null;
    bannerFrames = 0;
    spawnHitSparks(particles, 640, 480, HITSPARK_COLORS, 22, true);
    spreadStagedSparks();
  } else if (shot === 'special') {
    startMatch();
    player1.x = 480;
    player2.x = 700;
    player1.health = 88;
    player2.health = 41;
    player1.meter = 0;
    player2.meter = 100;
    player1.facing = 1;
    player2.facing = -1;
    player1.state = FIGHTER_STATES.ATTACK;
    player1.currentMove = 'special';
    player1.moveFrame = 16;
    player2.state = FIGHTER_STATES.HIT;
    player2.stateFrame = 3;
    player2.flashFrame = 6;
    timerFrames = 35 * 60;
    banner = null;
    bannerFrames = 0;
    spawnHitSparks(particles, 690, 470, HITSPARK_COLORS, 26, true);
    spreadStagedSparks();
  } else if (shot === 'winner') {
    startMatch();
    player1.roundsWon = 2;
    player2.roundsWon = 1;
    player2.health = 0;
    player2.state = FIGHTER_STATES.KO;
    player1.state = FIGHTER_STATES.WIN;
    screen = SCREENS.WINNER;
  }
  // 'title' needs nothing: the game already opens on the title screen.
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
// A staged screenshot scene stays frozen mid-pose: no timer, no state decay.
const freezeScene = shot !== null;
if (shot) stageShot(shot);

requestAnimationFrame(frame);
