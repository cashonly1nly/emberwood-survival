// Day/night clock: a 150-second day, 90 seconds of daylight, then night.

import { DAY_LENGTH, DAYLIGHT } from './config.js';

export function dayProgress(state) {
  return state.clock / DAY_LENGTH;
}

export function isNight(state) {
  return state.clock >= DAYLIGHT;
}

export function darkness(state) {
  if (!isNight(state)) {
    const t = state.clock / DAYLIGHT;
    if (t < 0.75) return 0;
    return ((t - 0.75) / 0.25) * 0.25;
  }
  const t = (state.clock - DAYLIGHT) / (DAY_LENGTH - DAYLIGHT);
  if (t < 0.12) return 0.25 + (t / 0.12) * 0.3;
  if (t > 0.85) return 0.55 - ((t - 0.85) / 0.15) * 0.55;
  return 0.55;
}

export function advanceClock(state, dt) {
  state.clock += dt;
  if (state.clock >= DAY_LENGTH) {
    state.clock -= DAY_LENGTH;
    state.day += 1;
    state.nightSpawned = 0;
    return true;
  }
  return false;
}

export function clockLabel(state) {
  const phase = state.clock < 8 ? 'Dawn' : state.clock > 80 ? 'Dusk' : isNight(state) ? 'Night' : 'Day';
  return `Day ${state.day} — ${phase}`;
}
