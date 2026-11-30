// The survivor's pack: wood, stone, berries and torches.

import { EAT_BERRY } from './config.js';

export const SLOTS = [
  { key: 'wood', label: 'Wood', icon: '🪵' },
  { key: 'stone', label: 'Stone', icon: '🪨' },
  { key: 'berry', label: 'Berries', icon: '🫐' },
  { key: 'torch', label: 'Torch', icon: '🔥' },
];

export function addResource(player, kind, amount) {
  player.pack[kind] = (player.pack[kind] || 0) + amount;
}

export function hasResources(player, cost) {
  for (const [kind, amount] of Object.entries(cost)) {
    if ((player.pack[kind] || 0) < amount) return false;
  }
  return true;
}

export function spendResources(player, cost) {
  for (const [kind, amount] of Object.entries(cost)) {
    player.pack[kind] = (player.pack[kind] || 0) - amount;
  }
}

export function eatBerry(player) {
  if ((player.pack.berry || 0) <= 0) return false;
  player.pack.berry -= 1;
  player.hunger = Math.min(100, player.hunger + EAT_BERRY.hunger);
  player.health = Math.min(100, player.health + EAT_BERRY.health);
  return true;
}

export function hotbarRows(player) {
  return SLOTS.map((slot) => ({ ...slot, count: player.pack[slot.key] || 0 }));
}
