// Emberwood Survival — tuning constants and palette.

export const VIEW = { width: 1280, height: 720 };
export const TILE = 40;
export const WORLD = { cols: 48, rows: 30, width: 1920, height: 1200 };
export const STEP = 1 / 60;
export const DAY_LENGTH = 150;
export const DAYLIGHT = 90;
export const WIN_DAY = 4;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  gatherRange: 78,
  gatherTime: 0.9,
  attackRange: 74,
  attackArc: 1.9,
  attackDamage: 25,
  attackCooldown: 0.45,
  invulnerable: 0.8,
};

export const WOLF = {
  radius: 15,
  speed: 150,
  nightSpeed: 178,
  maxHealth: 30,
  damage: 9,
  attackCooldown: 1.1,
  fireRepelRadius: 150,
  spawnPerNight: 4,
};

export const RESOURCE = {
  treeWood: 3,
  rockStone: 3,
  bushBerries: 2,
  respawnSeconds: 45,
};

export const CRAFT = {
  campfire: { wood: 5, stone: 3, label: 'Campfire' },
  wall: { wood: 4, stone: 0, label: 'Wooden Wall' },
  shelter: { wood: 8, stone: 4, label: 'Shelter' },
  torch: { wood: 2, stone: 0, label: 'Torch' },
};

export const EAT_BERRY = { hunger: 26, health: 6 };

export const HUNGER = {
  dayPerSecond: 0.55,
  nightPerSecond: 0.85,
  rainExtra: 0.25,
  starveDamagePerSecond: 2.5,
};

export const PALETTE = {
  grassLight: '#6da34a',
  grassDark: '#5a8f3e',
  grassDry: '#8aa653',
  dirt: '#8a6b46',
  dirtDark: '#755a39',
  water: '#3f7fa8',
  waterDeep: '#2f6488',
  treeTrunk: '#6b4a2b',
  treeLeaf: '#2f7a33',
  treeLeafLight: '#4da34d',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berry: '#c0392b',
  berryBush: '#2e6b2f',
  playerSkin: '#f2c79b',
  playerShirt: '#c96f2e',
  playerPants: '#4a5d7a',
  playerHair: '#5b3a1e',
  wolf: '#5d6068',
  wolfDark: '#3c3f45',
  wolfEye: '#ffcf3f',
  fire: '#ff9a2e',
  fireCore: '#ffd23f',
  wall: '#a67c4e',
  shelterRoof: '#b5542e',
  hudPanel: 'rgba(20, 26, 18, 0.78)',
  hudText: '#f4ead2',
  hudMuted: '#c9bd9a',
  health: '#e5534b',
  hunger: '#f2a93b',
  nightOverlay: 'rgba(10, 16, 44, 0.55)',
  duskOverlay: 'rgba(64, 32, 64, 0.28)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberwood-survival.best-day';
