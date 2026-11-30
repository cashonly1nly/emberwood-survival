// The survivor: movement, gathering, eating and hunger.

import { EAT_BERRY, HUNGER, PLAYER, WORLD } from './config.js';
import { isWalkable, nearestResource, hitResource, addFloater, addBurst } from './world.js';
import { eatBerry } from './inventory.js';

export function createPlayer(x, y) {
  return {
    x, y,
    facing: 0,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    pack: { wood: 0, stone: 0, berry: 0, torch: 0 },
    gatherTarget: null,
    gatherProgress: 0,
    attackTimer: 0,
    swingTimer: 0,
    invuln: 0,
    hurtFlash: 0,
    moving: false,
    stepTimer: 0,
  };
}

function blockedByWalls(state, x, y) {
  for (const s of state.structures || []) {
    if (s.kind !== 'wall') continue;
    const dx = x - s.x;
    const dy = y - s.y;
    if (Math.hypot(dx, dy) < 30) return true;
  }
  return false;
}

export function movePlayer(state, input, dt) {
  const player = state.player;
  let mx = input.moveX || 0;
  let my = input.moveY || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  player.moving = len > 0.1;
  if (player.moving) player.facing = Math.atan2(my, mx);

  const gathering = player.gatherTarget !== null;
  const speed = PLAYER.speed * (gathering ? 0.4 : 1);

  // Axis-separated movement so the player slides along water and walls.
  const nx = player.x + mx * speed * dt;
  if (isWalkable(state.world, nx, player.y) && !blockedByWalls(state, nx, player.y)) {
    player.x = nx;
  }
  const ny = player.y + my * speed * dt;
  if (isWalkable(state.world, player.x, ny) && !blockedByWalls(state, player.x, ny)) {
    player.y = ny;
  }

  player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
  player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));

  if (player.moving) {
    player.stepTimer += dt;
  } else {
    player.stepTimer = 0;
  }
}

export function gatherStep(state, input, dt) {
  const player = state.player;
  const wantGather = Boolean(input.gather || input.mouseGather);
  if (!wantGather) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return null;
  }
  const target = nearestResource(state.world, player.x, player.y, PLAYER.gatherRange);
  if (!target) {
    player.gatherTarget = null;
    player.gatherProgress = 0;
    return null;
  }
  player.gatherTarget = target;
  player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  player.gatherProgress += dt / PLAYER.gatherTime;
  if (state.world.random.next() < 0.35) {
    addBurst(state.world, target.x, target.y, '#c9bd9a', 1);
  }
  if (player.gatherProgress >= 1) {
    player.gatherProgress = 0;
    player.gatherTarget = null;
    const payout = hitResource(state.world, target);
    if (payout) {
      player.pack[payout.kind] = (player.pack[payout.kind] || 0) + payout.amount;
      addFloater(state.world, target.x, target.y - 30, `+${payout.amount} ${payout.kind}`, '#ffd23f');
      addBurst(state.world, target.x, target.y, '#ffd23f', 8);
      return { type: 'gather' };
    }
    return { type: 'chop' };
  }
  return null;
}

export function eatStep(state, input) {
  if (!input.eat) return null;
  const player = state.player;
  if (eatBerry(player)) {
    addFloater(state.world, player.x, player.y - 30, `+${EAT_BERRY.hunger} hunger`, '#7ddc7d');
    return { type: 'eat' };
  }
  state.message = 'No berries — gather from berry bushes';
  state.messageTimer = 1.5;
  return null;
}

export function hungerStep(state, dt) {
  const player = state.player;
  let drain = state.night ? HUNGER.nightPerSecond : HUNGER.dayPerSecond;
  if (state.world.raining) drain += HUNGER.rainExtra;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health -= HUNGER.starveDamagePerSecond * dt;
    if (player.health <= 0) {
      player.health = 0;
      return true;
    }
  }
  return false;
}
