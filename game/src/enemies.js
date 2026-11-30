// Wolves: they hunt at night and fear the firelight.

import { WOLF, WORLD } from './config.js';
import { isWalkable } from './world.js';
import { fireGlowRadius } from './crafting.js';

export function spawnWolf(state, random) {
  const angle = random.range(0, Math.PI * 2);
  const dist = random.range(620, 780);
  let x = state.player.x + Math.cos(angle) * dist;
  let y = state.player.y + Math.sin(angle) * dist;
  x = Math.max(30, Math.min(WORLD.width - 30, x));
  y = Math.max(30, Math.min(WORLD.height - 30, y));
  const wolf = {
    x, y,
    health: WOLF.maxHealth,
    speed: WOLF.speed,
    attackTimer: 0,
    lunge: 0,
    phase: random.range(0, Math.PI * 2),
    flash: 0,
  };
  state.wolves.push(wolf);
  return wolf;
}

export function wolvesForNight(day) {
  return Math.min(2 + day, 8);
}

export function updateWolves(state, dt) {
  const player = state.player;
  const events = [];
  for (let i = state.wolves.length - 1; i >= 0; i--) {
    const wolf = state.wolves[i];
    if (wolf.health <= 0) {
      state.wolves.splice(i, 1);
      continue;
    }
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.attackTimer > 0) wolf.attackTimer -= dt;
    if (wolf.lunge > 0) wolf.lunge -= dt;

    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    // Circling wobble so the pack doesn't march in a straight line.
    const wobble = Math.sin(state.time * 1.7 + wolf.phase) * 0.45;
    const moveAngle = angle + wobble;

    let speed = state.night ? WOLF.nightSpeed : WOLF.speed;
    if (wolf.lunge > 0) speed *= 1.9;

    let nx = wolf.x + Math.cos(moveAngle) * speed * dt;
    let ny = wolf.y + Math.sin(moveAngle) * speed * dt;

    // Walls block wolves.
    for (const s of state.structures) {
      if (s.kind !== 'wall') continue;
      if (Math.hypot(nx - s.x, ny - s.y) < 34) {
        nx = wolf.x;
        ny = wolf.y;
        break;
      }
    }
    // Campfire glow repels them unless the player is right there.
    if (dist > 90) {
      for (const s of state.structures) {
        const glow = fireGlowRadius(s);
        if (glow > 0 && Math.hypot(nx - s.x, ny - s.y) < glow) {
          nx = wolf.x;
          ny = wolf.y;
          break;
        }
      }
    }
    // Wolves won't swim.
    if (!isWalkable(state.world, nx, ny)) {
      nx = wolf.x;
      ny = wolf.y;
    }
    wolf.x = nx;
    wolf.y = ny;

    // Lunge when close enough and able.
    if (dist < 120 && wolf.lunge <= 0 && wolf.attackTimer <= 0) {
      wolf.lunge = 0.35;
    }

    // Bite the player.
    if (dist < 34 && wolf.attackTimer <= 0) {
      wolf.attackTimer = WOLF.attackCooldown;
      if (player.invuln <= 0) {
        player.health -= WOLF.damage;
        player.invuln = 0.8;
        player.hurtFlash = 0.5;
        events.push({ type: 'playerHurt' });
      }
    }
  }
  return events;
}

export function swingAtWolves(state, range, arc, damage) {
  const player = state.player;
  let anyHit = false;
  for (const wolf of state.wolves) {
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range + WOLF.radius) continue;
    const angle = Math.atan2(dy, dx);
    let diff = angle - player.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc / 2 + 0.35) continue;
    wolf.health -= damage;
    wolf.flash = 0.25;
    const kb = 46;
    wolf.x = Math.max(30, Math.min(WORLD.width - 30, wolf.x + Math.cos(angle) * kb));
    wolf.y = Math.max(30, Math.min(WORLD.height - 30, wolf.y + Math.sin(angle) * kb));
    anyHit = true;
  }
  return anyHit ? { type: 'wolfHit' } : null;
}
