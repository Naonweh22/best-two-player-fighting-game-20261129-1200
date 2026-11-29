// Ember Clash — moves.js
// Hit resolution between the two fighters: attack boxes against hurt boxes,
// chip damage on block, meter gain, hit sparks and hit-stop. Pure logic, no drawing.

import { MOVES } from './config.js';

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolveHits(attacker, defender, onHit) {
  const box = attacker.attackBox;
  if (!box || attacker.moveHasHit) return false;
  if (!boxesOverlap(box, defender.hurtBox)) return false;
  attacker.moveHasHit = true;
  const result = defender.takeHit(box.move, attacker);
  if (!result) return false;
  const move = MOVES[box.move];
  attacker.gainMeter(move.meter);
  const hitX = attacker.facing === 1 ? box.x + box.w : box.x;
  const hitY = box.y + box.h / 2;
  onHit({
    x: hitX,
    y: hitY,
    move: box.move,
    blocked: result.blocked,
    damage: result.damage,
    ko: result.ko,
    attacker,
    defender,
  });
  return true;
}

// Both fighters may land a hit on the same frame; resolve the faster move first.
export function resolveRoundHits(fighterA, fighterB, onHit) {
  const aFirst = (fighterA.moveFrame ?? 99) <= (fighterB.moveFrame ?? 99);
  if (aFirst) {
    resolveHits(fighterA, fighterB, onHit);
    resolveHits(fighterB, fighterA, onHit);
  } else {
    resolveHits(fighterB, fighterA, onHit);
    resolveHits(fighterA, fighterB, onHit);
  }
}

export function moveNameLabel(def, moveName) {
  if (moveName === 'special') return def.specialName;
  if (moveName === 'kick') return 'KICK';
  if (moveName === 'jab') return 'JAB';
  return moveName.toUpperCase();
}
