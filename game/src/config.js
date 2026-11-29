// Ember Clash — config.js
// Every tunable number for the fight lives here: arena size, fighter bodies,
// move data and round rules. Nothing in this file draws or listens to input.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 620,
  leftWall: 60,
  rightWall: 1220,
  roundTime: 60,
  roundsToWin: 2,
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpSpeed: 15.5,
};

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'The Furnace Brawler',
    body: '#e8491d',
    bodyDark: '#a82e0e',
    trim: '#ffb347',
    skin: '#f2c184',
    hair: '#ff6a00',
    accent: '#ffd23f',
    height: 168,
    width: 62,
    weight: 1.15,
    speed: 3.1,
    jump: 14.8,
    // Jab is quick and short, kick reaches further, special lunges far.
    jabDamage: 5,
    kickDamage: 9,
    specialDamage: 15,
    specialName: 'FURNACE RUSH',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'The Current Striker',
    body: '#0e7fa8',
    bodyDark: '#075a7a',
    trim: '#5ef2d6',
    skin: '#e8c9a0',
    hair: '#123a5c',
    accent: '#7ef9ff',
    height: 178,
    width: 54,
    weight: 0.95,
    speed: 3.8,
    jump: 16.2,
    jabDamage: 4,
    kickDamage: 8,
    specialDamage: 13,
    specialName: 'TIDE SURGE',
  },
};

// Move table: startup frames, active frames, recovery frames, reach in pixels,
// damage, knockback and how long the hit freezes both fighters (hit-stop).
export const MOVES = {
  jab:    { startup: 4,  active: 3,  recovery: 8,  reach: 78,  damage: 0, knockback: 4,  hitStop: 4,  meter: 8 },
  kick:   { startup: 9,  active: 4,  recovery: 15, reach: 118, damage: 0, knockback: 8,  hitStop: 6,  meter: 12 },
  special:{ startup: 14, active: 10, recovery: 26, reach: 210, damage: 0, knockback: 14, hitStop: 9,  meter: -100 },
  block:  { startup: 0,  active: 0,  recovery: 0,  reach: 0,   damage: 0, knockback: 0,  hitStop: 0,  meter: 0 },
};

export const HITSPARK_COLORS = ['#ffd23f', '#ffffff', '#ff9a3d', '#7ef9ff'];

export const CONTROLS = {
  p1: [
    { label: 'Move', keys: 'A / D' },
    { label: 'Jump', keys: 'W' },
    { label: 'Block / Crouch', keys: 'S' },
    { label: 'Jab', keys: 'F' },
    { label: 'Kick', keys: 'G' },
    { label: 'Special', keys: 'H' },
  ],
  p2: [
    { label: 'Move', keys: '← / →' },
    { label: 'Jump', keys: '↑' },
    { label: 'Block / Crouch', keys: '↓' },
    { label: 'Jab', keys: 'J' },
    { label: 'Kick', keys: 'K' },
    { label: 'Special', keys: 'L' },
  ],
};

export function moveDamage(def, moveName) {
  if (moveName === 'jab') return def.jabDamage;
  if (moveName === 'kick') return def.kickDamage;
  if (moveName === 'special') return def.specialDamage;
  return 0;
}
