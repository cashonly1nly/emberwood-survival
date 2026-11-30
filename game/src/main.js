// Emberwood Survival — boot and the one loop.

import { BEST_KEY, PLAYER, STEP, WIN_DAY } from './config.js';
import { createRandom } from './random.js';
import { createWorldState, updateWorld } from './world.js';
import { advanceClock, isNight } from './daynight.js';
import { createPlayer, movePlayer, gatherStep, eatStep, hungerStep } from './player.js';
import { tryBuild, shelterRest } from './crafting.js';
import { spawnWolf, wolvesForNight, updateWolves, swingAtWolves } from './enemies.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const debug = params.get('debug') === '1';
const seedParam = params.get('seed');
const seed = seedParam !== null ? (parseInt(seedParam, 10) >>> 0) : ((Math.random() * 4294967296) >>> 0);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let best = 0;
try {
  best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
} catch (e) {
  best = 0;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function saveBest(day) {
  if (day > best) {
    best = day;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch (e) {
      // Storage unavailable — the best day just won't persist.
    }
  }
}

function createGame() {
  let random = createRandom(seed);
  let state = null;

  function freshState() {
    return {
      time: 0,
      day: 1,
      clock: 6,
      night: false,
      world: createWorldState(random),
      player: createPlayer(960, 620),
      structures: [],
      wolves: [],
      nightSpawned: 0,
      spawnTimer: 0,
      message: '',
      messageTimer: 0,
      events: [],
      screen: SCREEN_PLAY,
      random,
    };
  }

  state = freshState();

  function reset() {
    random = createRandom(seed);
    state = freshState();
  }

  function build(kind) {
    const ok = tryBuild(state, kind);
    if (ok) audio.build();
    return ok;
  }

  function spawnWolfForShot() {
    return spawnWolf(state, random);
  }

  function step(dt, inputState) {
    const s = state;
    const p = s.player;
    s.time += dt;

    // Decay timers.
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.swingTimer > 0) p.swingTimer -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    if (s.messageTimer > 0) s.messageTimer -= dt;

    const wasNight = s.night;
    const dawned = advanceClock(s, dt);
    if (dawned) {
      if (s.day >= WIN_DAY) {
        s.screen = SCREEN_WIN;
        audio.win();
        audio.stopMusic();
        saveBest(s.day);
        announce(`You survived! Dawn of Day ${WIN_DAY} — the ember woods are yours.`);
        return;
      }
      audio.dawn();
      s.message = `Dawn of Day ${s.day} — you survived the night!`;
      s.messageTimer = 3;
    }
    s.night = isNight(s);
    if (s.night && !wasNight) {
      audio.startMusic(true);
      s.message = 'Night falls — the wolves are coming...';
      s.messageTimer = 3;
    }

    // Wolves spawn at night, one every 9 seconds, up to the night's quota.
    if (s.night && s.nightSpawned < wolvesForNight(s.day)) {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnWolf(s, random);
        s.nightSpawned += 1;
        s.spawnTimer = 9;
        audio.wolf();
      }
    }

    updateWorld(s.world, dt);

    movePlayer(s, inputState, dt);

    const gatherEvent = gatherStep(s, inputState, dt);
    if (gatherEvent) {
      if (gatherEvent.type === 'gather') audio.gather();
      else audio.chop();
      s.events.push(gatherEvent);
    }

    if (inputState.attack && p.attackTimer <= 0) {
      p.attackTimer = PLAYER.attackCooldown;
      p.swingTimer = 0.35;
      audio.swing();
      const hit = swingAtWolves(s, PLAYER.attackRange, PLAYER.attackArc, PLAYER.attackDamage);
      if (hit) {
        audio.hit();
        s.events.push(hit);
      }
    }

    if (inputState.build) build(inputState.build);

    const eatEvent = eatStep(s, inputState);
    if (eatEvent) {
      audio.eat();
      s.events.push(eatEvent);
    }

    shelterRest(s, dt);

    const wolfEvents = updateWolves(s, dt);
    for (const ev of wolfEvents) {
      if (ev.type === 'playerHurt') audio.hurt();
      s.events.push(ev);
    }

    // Wolf bites can kill too — hunger is not the only way to die.
    if (p.health <= 0) {
      p.health = 0;
      s.screen = SCREEN_OVER;
      audio.stopMusic();
      saveBest(s.day);
      announce(`The woods claim you. You survived to Day ${s.day}.`);
      return;
    }

    if (hungerStep(s, dt)) {
      s.screen = SCREEN_OVER;
      audio.stopMusic();
      saveBest(s.day);
      announce(`The woods claim you. You survived to Day ${s.day}.`);
    }
  }

  const game = {
    get state() { return state; },
    get random() { return random; },
    reset,
    step,
    build,
    spawnWolfForShot,
  };
  return game;
}

const game = createGame();

function runShot(name) {
  stageShot(name, game);
  // Paint twice so the frame is settled, then signal readiness.
  requestAnimationFrame(() => {
    renderer.draw(game.state, SCREEN_PLAY, best);
    requestAnimationFrame(() => {
      renderer.draw(game.state, SCREEN_PLAY, best);
      window.__shotReady = true;
    });
  });
}

function runGame() {
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());
  announce('Emberwood Survival. Press Enter or click to start.');

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) {
      game.state.screen = SCREEN_PAUSED;
    }
  });

  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;

    const inputState = input.read();
    const actions = input.takeActions();

    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }

    const screen = game.state.screen;
    const confirm = (actions & ACTION_CONFIRM) !== 0 || inputState.mouseClicked;

    if (screen === SCREEN_TITLE) {
      if (confirm) {
        audio.unlock();
        audio.startMusic(false);
        game.state.screen = SCREEN_PLAY;
        announce('Day 1. Gather wood, stone and berries before night falls.');
      } else {
        // The title screen's woods drift slowly behind the panel.
        game.state.time += dt;
        updateWorld(game.state.world, dt * 0.5);
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        game.state.screen = SCREEN_PAUSED;
        announce('Paused. Press P or Enter to resume.');
      } else {
        acc += dt;
        let firstStep = true;
        while (acc >= STEP) {
          // The first step uses this frame's input (which carries the
          // edge-triggered eat/build flags); later steps re-read held keys.
          game.step(STEP, firstStep ? inputState : input.read());
          firstStep = false;
          acc -= STEP;
          if (game.state.screen !== SCREEN_PLAY) break;
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if ((actions & ACTION_PAUSE) !== 0 || confirm) {
        game.state.screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    } else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
      if (confirm) {
        game.reset();
        audio.startMusic(false);
        game.state.screen = SCREEN_PLAY;
        announce('Day 1. Gather wood, stone and berries before night falls.');
      }
    }

    renderer.draw(game.state, game.state.screen, best);
  }

  requestAnimationFrame(frame);
}

if (debug) {
  window.__emberwood = {
    get state() { return game.state; },
    game,
    start() {
      game.reset();
      game.state.screen = SCREEN_PLAY;
    },
    fastForward(seconds) {
      const neutral = {
        moveX: 0, moveY: 0, gather: false, mouseGather: false,
        attack: false, eat: false, build: null,
        mouseX: 0, mouseY: 0, mouseClicked: false,
      };
      const steps = Math.round(seconds / STEP);
      for (let i = 0; i < steps; i++) {
        if (game.state.screen !== SCREEN_PLAY) break;
        game.step(STEP, { ...neutral });
      }
    },
  };
}

if (shotName) {
  renderer.resize();
  runShot(shotName);
} else {
  runGame();
}
