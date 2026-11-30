// Tile map, resources, floaters, particles and rain.

import { RESOURCE, TILE, WORLD } from './config.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

export function createWorldState(random) {
  const tiles = [];
  for (let row = 0; row < WORLD.rows; row++) {
    const line = [];
    for (let col = 0; col < WORLD.cols; col++) {
      line.push(random.next() < 0.12 ? 'dry' : 'grass');
    }
    tiles.push(line);
  }
  // A winding dirt path across the middle of the map.
  for (let col = 0; col < WORLD.cols; col++) {
    const row = 15 + Math.round(Math.sin(col * 0.35) * 3);
    tiles[row][col] = 'dirt';
    if (row + 1 < WORLD.rows) tiles[row + 1][col] = 'dirt';
  }
  // A pond in the top-left corner.
  for (let row = 3; row <= 7; row++) {
    for (let col = 3; col <= 8; col++) {
      tiles[row][col] = 'water';
    }
  }

  const world = {
    tiles,
    resources: [],
    floaters: [],
    particles: [],
    raining: false,
    rainTimer: random.range(40, 90),
    rainDrops: [],
    random,
    time: 0,
  };

  const used = new Set();
  function freeSpot() {
    for (let tries = 0; tries < 400; tries++) {
      const col = random.int(1, WORLD.cols - 2);
      const row = random.int(1, WORLD.rows - 2);
      const tile = tiles[row][col];
      if (tile === 'water' || tile === 'dirt') continue;
      const key = col + ',' + row;
      if (used.has(key)) continue;
      used.add(key);
      return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 };
    }
    return null;
  }

  function scatter(kind, count, health) {
    for (let i = 0; i < count; i++) {
      const spot = freeSpot();
      if (!spot) break;
      world.resources.push({
        kind,
        x: spot.x,
        y: spot.y,
        health,
        maxHealth: health,
        respawn: 0,
        sway: random.range(0, Math.PI * 2),
      });
    }
  }
  scatter(KIND_TREE, 46, RESOURCE.treeWood);
  scatter(KIND_ROCK, 26, RESOURCE.rockStone);
  scatter(KIND_BUSH, 20, RESOURCE.bushBerries);

  return world;
}

export function tileAt(world, x, y) {
  const col = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);
  if (col < 0 || col >= WORLD.cols || row < 0 || row >= WORLD.rows) return 'grass';
  return world.tiles[row][col];
}

export function isWalkable(world, x, y) {
  return tileAt(world, x, y) !== 'water';
}

export function nearestResource(world, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const res of world.resources) {
    if (res.health <= 0) continue;
    const dx = res.x - x;
    const dy = res.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist <= bestDist) {
      bestDist = dist;
      best = res;
    }
  }
  return best;
}

export function hitResource(world, res) {
  res.health -= 1;
  if (res.health > 0) return null;
  res.respawn = RESOURCE.respawnSeconds;
  if (res.kind === KIND_TREE) return { kind: 'wood', amount: RESOURCE.treeWood };
  if (res.kind === KIND_ROCK) return { kind: 'stone', amount: RESOURCE.rockStone };
  return { kind: 'berry', amount: RESOURCE.bushBerries };
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#f4ead2', life: 1.4, maxLife: 1.4 });
}

export function addBurst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.random.range(0, Math.PI * 2);
    const speed = world.random.range(40, 130);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      life: world.random.range(0.5, 0.9),
      maxLife: 0.9,
    });
  }
}

export function updateWorld(world, dt) {
  world.time += dt;

  // Regrow fallen resources.
  for (const res of world.resources) {
    if (res.health <= 0 && res.respawn > 0) {
      res.respawn -= dt;
      if (res.respawn <= 0) {
        res.respawn = 0;
        res.health = res.maxHealth;
      }
    }
  }

  // Floaters drift up and fade.
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 26 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  // Particles drift and fade.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  // Rain comes and goes on a timer.
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    if (world.raining) {
      world.raining = false;
      world.rainTimer = 45 + world.random.next() * 60;
    } else {
      world.raining = true;
      world.rainTimer = 18 + world.random.next() * 14;
    }
  }

  if (world.raining) {
    while (world.rainDrops.length < 90) {
      world.rainDrops.push({
        x: world.random.range(0, WORLD.width),
        y: world.random.range(-40, 0),
        speed: world.random.range(520, 680),
      });
    }
  }
  for (let i = world.rainDrops.length - 1; i >= 0; i--) {
    const drop = world.rainDrops[i];
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * 0.18 * dt;
    if (drop.y > 760) world.rainDrops.splice(i, 1);
  }
}
