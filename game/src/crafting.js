// Building: campfires, walls, shelters and torches.

import { CRAFT, WORLD } from './config.js';
import { hasResources, spendResources } from './inventory.js';
import { addFloater } from './world.js';

export const BUILD_CAMPFIRE = 'campfire';
export const BUILD_WALL = 'wall';
export const BUILD_SHELTER = 'shelter';
export const BUILD_TORCH = 'torch';

export function buildMenu() {
  return [
    { key: 'B', build: BUILD_CAMPFIRE, name: 'Campfire', cost: { wood: 5, stone: 3 }, hint: 'keeps wolves back, cooks by its light' },
    { key: 'V', build: BUILD_WALL, name: 'Wooden Wall', cost: { wood: 4 }, hint: 'blocks wolves' },
    { key: 'C', build: BUILD_SHELTER, name: 'Shelter', cost: { wood: 8, stone: 4 }, hint: 'rest slowly nearby' },
    { key: 'T', build: BUILD_TORCH, name: 'Torch', cost: { wood: 2 }, hint: 'a ring of light' },
  ];
}

function costText(cost) {
  const parts = [];
  if (cost.wood) parts.push(`${cost.wood} wood`);
  if (cost.stone) parts.push(`${cost.stone} stone`);
  return parts.join(' ');
}

export function tryBuild(state, kind) {
  const recipe = CRAFT[kind];
  if (!recipe) return false;
  const player = state.player;
  if (!hasResources(player, recipe)) {
    state.message = `Need ${costText(recipe)} for ${recipe.label}`;
    state.messageTimer = 2;
    return false;
  }
  const dist = 56;
  let x = player.x + Math.cos(player.facing) * dist;
  let y = player.y + Math.sin(player.facing) * dist;
  x = Math.max(30, Math.min(WORLD.width - 30, x));
  y = Math.max(30, Math.min(WORLD.height - 30, y));
  spendResources(player, recipe);
  const structure = {
    kind,
    x, y,
    health: kind === BUILD_WALL ? 60 : 9999,
  };
  state.structures.push(structure);
  addFloater(state.world, x, y - 28, `${recipe.label} built!`, '#ffd23f');
  state.message = `${recipe.label} built`;
  state.messageTimer = 1.5;
  return true;
}

export function fireGlowRadius(structure) {
  if (structure.kind === BUILD_CAMPFIRE) return 170;
  if (structure.kind === BUILD_TORCH) return 110;
  return 0;
}

export function insideFireGlow(state, x, y) {
  for (const s of state.structures) {
    const radius = fireGlowRadius(s);
    if (radius > 0 && Math.hypot(x - s.x, y - s.y) < radius) return true;
  }
  return false;
}

export function shelterRest(state, dt) {
  const player = state.player;
  for (const s of state.structures) {
    if (s.kind !== BUILD_SHELTER) continue;
    if (Math.hypot(player.x - s.x, player.y - s.y) < 120) {
      player.health = Math.min(100, player.health + 2.2 * dt);
      return;
    }
  }
}
