// Deterministic staged scenes for screenshots. An autopilot steers the
// survivor toward a target (move toward it, gather when within 46px, build
// when affordable) and runSteps plays the real engine forward in fixed steps.

import { STEP } from './config.js';
import { addResource } from './inventory.js';
import { spawnWolf } from './enemies.js';

const NEUTRAL_INPUT = {
  moveX: 0, moveY: 0, gather: false, mouseGather: false,
  attack: false, eat: false, build: null,
  mouseX: 0, mouseY: 0, mouseClicked: false,
};

function nearestOfKind(state, kind) {
  let best = null;
  let bestDist = Infinity;
  for (const res of state.world.resources) {
    if (res.kind !== kind || res.health <= 0) continue;
    const dist = Math.hypot(res.x - state.player.x, res.y - state.player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = res;
    }
  }
  return best;
}

function canAffordCampfire(player) {
  return (player.pack.wood || 0) >= 5 && (player.pack.stone || 0) >= 3;
}

function runSteps(game, seconds, inputFn) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (game.state.screen !== 'play') break;
    game.step(STEP, inputFn ? inputFn() : { ...NEUTRAL_INPUT });
  }
}

function autopilot(game, seconds, kind, buildCampfire) {
  const state = game.state;
  let built = false;
  runSteps(game, seconds, () => {
    const target = nearestOfKind(state, kind);
    let moveX = 0;
    let moveY = 0;
    let gather = false;
    if (target) {
      const dx = target.x - state.player.x;
      const dy = target.y - state.player.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 46) {
        moveX = dx / dist;
        moveY = dy / dist;
      } else {
        gather = true;
      }
    }
    if (buildCampfire && !built && canAffordCampfire(state.player)) {
      built = true;
      game.build('campfire');
    }
    return {
      moveX, moveY, gather, mouseGather: false,
      attack: false, eat: false, build: null,
      mouseX: 0, mouseY: 0, mouseClicked: false,
    };
  });
}

function clearFloaters(state) {
  state.world.floaters.length = 0;
}

function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 10;
}

function stageGather(game) {
  const state = game.state;
  autopilot(game, 14, 'tree', false);
  const tree = nearestOfKind(state, 'tree');
  if (tree) {
    state.player.x = tree.x - 48;
    state.player.y = tree.y + 8;
    state.player.facing = Math.atan2(tree.y - state.player.y, tree.x - state.player.x);
    state.player.gatherTarget = tree;
    state.player.gatherProgress = 0.6;
    state.player.swingTimer = 0.2;
  }
  clearFloaters(state);
  setMessage(state, 'Chopping wood — hold E to gather');
}

function stageBuild(game) {
  const state = game.state;
  autopilot(game, 30, 'tree', false);
  autopilot(game, 12, 'rock', true);
  addResource(state.player, 'wood', 20);
  addResource(state.player, 'stone', 12);
  state.player.facing = 0;
  game.build('campfire');
  state.player.facing = -Math.PI / 2;
  game.build('wall');
  state.player.facing = Math.PI;
  game.build('shelter');
  clearFloaters(state);
  setMessage(state, 'Campfire lit, wall up, shelter built — ready for the night');
}

function stageNight(game) {
  const state = game.state;
  autopilot(game, 26, 'tree', true);
  addResource(state.player, 'wood', 8);
  addResource(state.player, 'stone', 6);
  game.build('campfire');
  state.clock = 118;
  state.night = true;
  for (let i = 0; i < 3; i++) spawnWolf(state, state.random);
  // The night's quota is already spent so the engine doesn't add a 4th.
  state.nightSpawned = 3;
  runSteps(game, 4, null);
  clearFloaters(state);
}

function stageCover(game) {
  const state = game.state;
  autopilot(game, 24, 'tree', false);
  autopilot(game, 10, 'bush', false);
  autopilot(game, 10, 'rock', true);
  addResource(state.player, 'wood', 25);
  addResource(state.player, 'stone', 14);
  addResource(state.player, 'berry', 4);
  state.player.facing = 0;
  game.build('campfire');
  state.player.facing = -Math.PI / 2;
  game.build('wall');
  state.player.facing = Math.PI;
  game.build('shelter');
  state.player.facing = 0.4;
  const fires = state.structures.filter((s) => s.kind === 'campfire');
  const fire = fires[fires.length - 1];
  if (fire) {
    state.player.x = fire.x + 70;
    state.player.y = fire.y + 46;
  }
  clearFloaters(state);
  setMessage(state, 'Day 1 — campfire lit, walls up. Night is coming.');
  state.clock = 62;
  const wolf = spawnWolf(state, state.random);
  wolf.x = Math.max(30, Math.min(1890, state.player.x + 260));
  wolf.y = Math.max(30, Math.min(1170, state.player.y - 120));
}

export function stageShot(name, game) {
  game.reset();
  if (name === 'gather') stageGather(game);
  else if (name === 'build') stageBuild(game);
  else if (name === 'night') stageNight(game);
  else stageCover(game);
  game.state.screen = 'play';
  return { screen: 'play' };
}
