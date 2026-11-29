// Ember Clash — fighter.js
// One fighter: position, velocity, health, meter, facing, and the state machine
// that walks, jumps, crouches, blocks, attacks, takes hits and gets knocked out.

import { ARENA, MOVES, moveDamage } from './config.js';

export const FIGHTER_STATES = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.width = def.width;
    this.height = def.height;
    this.health = 100;
    this.maxHealth = 100;
    this.meter = 0;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrame = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.specialCooldown = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.walkCycle = 0;
    this.flashFrame = 0;
    this.roundsWon = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = ARENA.floorY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = this.maxHealth;
    this.meter = 0;
    this.state = FIGHTER_STATES.IDLE;
    this.stateFrame = 0;
    this.currentMove = null;
    this.specialCooldown = 0;
    this.blocking = false;
    this.crouching = false;
    this.onGround = true;
    this.flashFrame = 0;
  }

  get busy() {
    return this.state === FIGHTER_STATES.ATTACK || this.state === FIGHTER_STATES.HIT || this.state === FIGHTER_STATES.KO;
  }

  get attackBox() {
    if (this.state !== FIGHTER_STATES.ATTACK || !this.currentMove) return null;
    const move = MOVES[this.currentMove];
    const inActive = this.moveFrame >= move.startup && this.moveFrame < move.startup + move.active;
    if (!inActive) return null;
    const front = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2;
    const reach = move.reach;
    // Chest-height box: it still connects against a crouching blocker, whose
    // hurt box is shorter but not low enough to duck a mid attack.
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - this.height * 0.8,
      w: reach,
      h: this.height * 0.62,
      move: this.currentMove,
    };
  }

  get hurtBox() {
    const h = this.crouching ? this.height * 0.68 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  startMove(name) {
    if (this.busy || !this.onGround) return false;
    if (name === 'special') {
      if (this.meter < 100 || this.specialCooldown > 0) return false;
      this.meter = 0;
      this.specialCooldown = 180;
    }
    this.currentMove = name;
    this.moveFrame = 0;
    this.moveHasHit = false;
    this.state = FIGHTER_STATES.ATTACK;
    this.stateFrame = 0;
    this.blocking = false;
    // A special lunges forward; a kick steps in a little.
    if (name === 'special') this.vx = this.facing * 7;
    if (name === 'kick') this.vx = this.facing * 1.6;
    return true;
  }

  takeHit(moveName, attacker) {
    if (this.state === FIGHTER_STATES.KO) return null;
    const move = MOVES[moveName];
    const damage = moveDamage(attacker.def, moveName);
    const blocked = this.blocking && this.onGround && this.facing !== attacker.facing;
    const dealt = blocked ? 1 : damage;
    this.health = Math.max(0, this.health - dealt);
    this.flashFrame = 6;
    const dir = attacker.facing;
    if (blocked) {
      this.vx = dir * move.knockback * 0.4;
      this.meter = Math.min(100, this.meter + 6);
      return { blocked: true, damage: dealt, ko: false };
    }
    this.state = FIGHTER_STATES.HIT;
    this.stateFrame = 0;
    this.currentMove = null;
    this.vx = dir * move.knockback * (this.def.weight ?? 1);
    if (this.health <= 0) {
      this.state = FIGHTER_STATES.KO;
      this.stateFrame = 0;
      this.vy = -9;
      this.onGround = false;
    }
    return { blocked: false, damage: dealt, ko: this.health <= 0 };
  }

  update(intent, opponent) {
    this._opponent = opponent;
    this.stateFrame++;
    if (this.flashFrame > 0) this.flashFrame--;
    if (this.specialCooldown > 0) this.specialCooldown--;
    if (this.moveFrame !== undefined && this.currentMove) this.moveFrame++;

    // Face the opponent while free to act.
    if (!this.busy) this.facing = opponent.x >= this.x ? 1 : -1;

    if (this.state === FIGHTER_STATES.KO) {
      this.applyPhysics();
      return;
    }

    if (this.state === FIGHTER_STATES.HIT) {
      if (this.stateFrame >= 14) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === FIGHTER_STATES.ATTACK) {
      const move = MOVES[this.currentMove];
      const total = move.startup + move.active + move.recovery;
      if (this.moveFrame >= total) {
        this.currentMove = null;
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    // Free to act: attacks first, then jump, block/crouch, walk.
    if (intent.jab) { this.startMove('jab'); this.applyPhysics(); return; }
    if (intent.kick) { this.startMove('kick'); this.applyPhysics(); return; }
    if (intent.special) { this.startMove('special'); this.applyPhysics(); return; }

    this.blocking = intent.block && this.onGround;
    this.crouching = intent.block && this.onGround;
    if (intent.jump && this.onGround) {
      this.vy = -this.def.jump;
      this.onGround = false;
      this.state = FIGHTER_STATES.JUMP;
      this.stateFrame = 0;
      this.blocking = false;
      this.crouching = false;
    } else if (this.blocking) {
      this.state = FIGHTER_STATES.BLOCK;
      this.vx = 0;
    } else if (!this.onGround) {
      this.state = FIGHTER_STATES.JUMP;
    } else if (intent.left || intent.right) {
      const dir = intent.left ? -1 : 1;
      // Never walk through the opponent: stop at body distance.
      const gap = Math.abs(opponent.x - this.x);
      const pushing = (dir === 1 && opponent.x > this.x) || (dir === -1 && opponent.x < this.x);
      this.vx = pushing && gap < 66 ? 0 : dir * this.def.speed;
      this.state = FIGHTER_STATES.WALK;
      this.walkCycle += 0.35;
    } else {
      this.state = FIGHTER_STATES.IDLE;
      this.vx = 0;
    }
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += ARENA.gravity;
    this.x += this.vx;
    this.y += this.vy;
    // Friction on the ground once a knockback fades.
    if (this.onGround && this.state !== FIGHTER_STATES.WALK && this.state !== FIGHTER_STATES.ATTACK) {
      this.vx *= 0.7;
      if (Math.abs(this.vx) < 0.2) this.vx = 0;
    }
    if (this.y >= ARENA.floorY) {
      this.y = ARENA.floorY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === FIGHTER_STATES.JUMP) {
        this.state = FIGHTER_STATES.IDLE;
        this.stateFrame = 0;
      }
    } else {
      this.onGround = false;
    }
    const half = this.width / 2;
    this.x = Math.max(ARENA.leftWall + half, Math.min(ARENA.rightWall - half, this.x));
    // Bodies never cross: a lunge stops at body distance instead of passing
    // through the opponent, so a point-blank special still connects.
    const other = this._opponent;
    if (other && this.state !== FIGHTER_STATES.KO && other.state !== FIGHTER_STATES.KO) {
      const gap = other.x - this.x;
      if (Math.abs(gap) < 58) {
        this.x = other.x - Math.sign(gap || 1) * 58;
        if (Math.sign(this.vx) === Math.sign(gap)) this.vx = 0;
      }
    }
  }

  gainMeter(amount) {
    this.meter = Math.min(100, this.meter + amount);
  }
}
