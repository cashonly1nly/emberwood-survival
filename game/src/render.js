// All drawing: the world, the HUD, and the screens. One canvas, logical
// view 1280x720 scaled to the window.

import { BEST_KEY, FONT, PALETTE, TILE, VIEW, WORLD, WIN_DAY } from './config.js';
import { darkness, isNight, dayProgress, clockLabel } from './daynight.js';
import { buildMenu, fireGlowRadius } from './crafting.js';
import { hotbarRows } from './inventory.js';
import { KIND_TREE, KIND_ROCK, KIND_BUSH } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightCtx = lightCanvas.getContext('2d');

  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    offsetX = (window.innerWidth - VIEW.width * scale) / 2;
    offsetY = (window.innerHeight - VIEW.height * scale) / 2;
    ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  }

  function camera(state) {
    const p = state.player;
    const cx = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, p.x));
    const cy = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, p.y));
    return { x: cx - VIEW.width / 2, y: cy - VIEW.height / 2 };
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTiles(state, cam) {
    const col0 = Math.max(0, Math.floor(cam.x / TILE));
    const col1 = Math.min(WORLD.cols - 1, Math.floor((cam.x + VIEW.width) / TILE));
    const row0 = Math.max(0, Math.floor(cam.y / TILE));
    const row1 = Math.min(WORLD.rows - 1, Math.floor((cam.y + VIEW.height) / TILE));
    for (let row = row0; row <= row1; row++) {
      for (let col = col0; col <= col1; col++) {
        const tile = state.world.tiles[row][col];
        const x = col * TILE;
        const y = row * TILE;
        const checker = (col + row) % 2 === 0;
        if (tile === 'water') {
          ctx.fillStyle = checker ? PALETTE.water : PALETTE.waterDeep;
        } else if (tile === 'dirt') {
          ctx.fillStyle = checker ? PALETTE.dirt : PALETTE.dirtDark;
        } else if (tile === 'dry') {
          ctx.fillStyle = PALETTE.grassDry;
        } else {
          ctx.fillStyle = checker ? PALETTE.grassLight : PALETTE.grassDark;
        }
        ctx.fillRect(x, y, TILE, TILE);
        if (tile === 'grass' && (col * 7 + row * 13) % 5 === 0) {
          // Small grass tuft strokes.
          ctx.strokeStyle = 'rgba(30, 90, 30, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 26);
          ctx.lineTo(x + 10, y + 16);
          ctx.moveTo(x + 20, y + 28);
          ctx.lineTo(x + 20, y + 17);
          ctx.moveTo(x + 28, y + 26);
          ctx.lineTo(x + 30, y + 17);
          ctx.stroke();
        }
      }
    }
  }

  function drawResource(res, time) {
    const { x, y } = res;
    if (res.health <= 0) return;
    const sway = Math.sin(time * 1.2 + res.sway) * 3;
    if (res.kind === KIND_TREE) {
      const scaleF = 0.55 + (res.health / res.maxHealth) * 0.45;
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(x - 4, y - 6, 8, 22);
      ctx.fillStyle = PALETTE.treeLeaf;
      ctx.beginPath();
      ctx.arc(x + sway, y - 22 * scaleF, 22 * scaleF, 0, Math.PI * 2);
      ctx.arc(x - 13 + sway, y - 8 * scaleF, 14 * scaleF, 0, Math.PI * 2);
      ctx.arc(x + 13 + sway, y - 8 * scaleF, 14 * scaleF, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.treeLeafLight;
      ctx.beginPath();
      ctx.arc(x - 6 + sway, y - 26 * scaleF, 10 * scaleF, 0, Math.PI * 2);
      ctx.fill();
    } else if (res.kind === KIND_ROCK) {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 10);
      ctx.lineTo(x - 12, y - 12);
      ctx.lineTo(x + 4, y - 16);
      ctx.lineTo(x + 18, y - 2);
      ctx.lineTo(x + 14, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 8);
      ctx.lineTo(x - 9, y - 9);
      ctx.lineTo(x + 3, y - 12);
      ctx.lineTo(x + 13, y + 1);
      ctx.lineTo(x + 10, y + 8);
      ctx.closePath();
      ctx.fill();
    } else if (res.kind === KIND_BUSH) {
      ctx.fillStyle = PALETTE.berryBush;
      ctx.beginPath();
      ctx.arc(x - 10, y + 4, 12, 0, Math.PI * 2);
      ctx.arc(x + 10, y + 4, 12, 0, Math.PI * 2);
      ctx.arc(x, y - 6, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      ctx.beginPath();
      ctx.arc(x - 9, y - 4, 3.5, 0, Math.PI * 2);
      ctx.arc(x + 8, y - 8, 3.5, 0, Math.PI * 2);
      ctx.arc(x + 2, y + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (res.health < res.maxHealth) {
      const w = 34;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(x - w / 2, y - 44, w, 5);
      ctx.fillStyle = '#7ddc7d';
      ctx.fillRect(x - w / 2, y - 44, (w * res.health) / res.maxHealth, 5);
    }
  }

  function drawStructure(s, time) {
    const { x, y } = s;
    if (s.kind === 'campfire') {
      ctx.fillStyle = PALETTE.rockDark;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      const flick = Math.sin(time * 9 + x) * 3 + Math.sin(time * 13) * 2;
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 6);
      ctx.quadraticCurveTo(x - 8, y - 18 + flick, x, y - 26 + flick);
      ctx.quadraticCurveTo(x + 8, y - 18 + flick, x + 12, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 6);
      ctx.quadraticCurveTo(x - 3, y - 8 + flick, x, y - 14 + flick);
      ctx.quadraticCurveTo(x + 3, y - 8 + flick, x + 6, y + 6);
      ctx.closePath();
      ctx.fill();
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#7d5a33';
      ctx.fillRect(x - 26, y - 14, 52, 28);
      ctx.fillStyle = PALETTE.wall;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x - 24 + i * 13, y - 12, 11, 24);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x - 26, y - 2, 52, 3);
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#8a6b46';
      ctx.fillRect(x - 30, y - 10, 60, 26);
      ctx.fillStyle = PALETTE.shelterRoof;
      ctx.beginPath();
      ctx.moveTo(x - 36, y - 8);
      ctx.lineTo(x, y - 34);
      ctx.lineTo(x + 36, y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(x - 8, y - 2, 16, 18);
    } else if (s.kind === 'torch') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 3, y - 4, 6, 22);
      const flick = Math.sin(time * 11 + y) * 2;
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.arc(x, y - 10 + flick, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(x, y - 10 + flick, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWolf(wolf) {
    const { x, y } = wolf;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const flash = wolf.flash > 0;
    ctx.fillStyle = flash ? '#c0392b' : PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = flash ? '#c0392b' : PALETTE.wolfDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 2);
    ctx.quadraticCurveTo(x - 32, y - 8, x - 30, y - 16);
    ctx.stroke();
    // Head and ears.
    ctx.fillStyle = flash ? '#c0392b' : PALETTE.wolf;
    ctx.beginPath();
    ctx.arc(x + 20, y - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 12);
    ctx.lineTo(x + 16, y - 20);
    ctx.lineTo(x + 21, y - 13);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath();
    ctx.arc(x + 23, y - 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.health < 30) {
      const w = 34;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(x - w / 2, y - 28, w, 5);
      ctx.fillStyle = PALETTE.health;
      ctx.fillRect(x - w / 2, y - 28, (w * Math.max(0, wolf.health)) / 30, 5);
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    const bob = p.moving ? Math.sin(p.stepTimer * 14) * 3 : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.fillStyle = PALETTE.playerPants;
    ctx.fillRect(p.x - 9, p.y + 4 + bob * 0.4, 7, 12);
    ctx.fillRect(p.x + 2, p.y + 4 - bob * 0.4, 7, 12);
    // Body.
    ctx.fillStyle = p.hurtFlash > 0 ? '#ff6b5e' : PALETTE.playerShirt;
    roundRect(p.x - 12, p.y - 10, 24, 22, 7);
    ctx.fill();
    // Head.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 18, 11, 0, Math.PI * 2);
    ctx.fill();
    // Hair.
    ctx.fillStyle = PALETTE.playerHair;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 21, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    // Axe arm — swings with swingTimer.
    const swing = p.swingTimer > 0 ? Math.sin((1 - p.swingTimer / 0.35) * Math.PI) * 1.1 : 0;
    const armAngle = p.facing + swing;
    const handX = p.x + Math.cos(armAngle) * 20;
    const handY = p.y - 2 + Math.sin(armAngle) * 20;
    ctx.strokeStyle = PALETTE.playerSkin;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 4);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.strokeStyle = '#8a6b46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + Math.cos(armAngle) * 12, handY + Math.sin(armAngle) * 12);
    ctx.stroke();
    ctx.fillStyle = '#b9bec7';
    ctx.beginPath();
    ctx.arc(handX + Math.cos(armAngle) * 16, handY + Math.sin(armAngle) * 16, 5, 0, Math.PI * 2);
    ctx.fill();
    // Gather progress ring.
    if (p.gatherTarget && p.gatherProgress > 0) {
      ctx.strokeStyle = 'rgba(255, 210, 63, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 18, 18, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawNight(state, cam) {
    const dark = darkness(state);
    if (dark <= 0) return;
    lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.fillStyle = `rgba(10, 16, 44, ${dark})`;
    lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.globalCompositeOperation = 'destination-out';
    function hole(wx, wy, radius) {
      const sx = wx - cam.x;
      const sy = wy - cam.y;
      const g = lightCtx.createRadialGradient(sx, sy, radius * 0.15, sx, sy, radius);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(sx, sy, radius, 0, Math.PI * 2);
      lightCtx.fill();
    }
    hole(state.player.x, state.player.y, 90);
    for (const s of state.structures) {
      const glow = fireGlowRadius(s);
      if (glow > 0) hole(s.x, s.y, glow);
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Moon top-right at night.
    if (isNight(state)) {
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath();
      ctx.arc(VIEW.width - 70, 60, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180, 180, 160, 0.6)';
      ctx.beginPath();
      ctx.arc(VIEW.width - 76, 54, 5, 0, Math.PI * 2);
      ctx.arc(VIEW.width - 62, 66, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFloatersAndParticles(state, cam) {
    for (const p of state.world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of state.world.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawRain(state) {
    if (!state.world.raining) return;
    ctx.strokeStyle = 'rgba(180, 200, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of state.world.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + 14);
    }
    ctx.stroke();
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText('🌧 Rain — hunger drains faster, find shelter', VIEW.width / 2, 130);
  }

  function bar(x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0) {
      roundRect(x, y, Math.max(4, w * frac), h, 4);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
  }

  function drawHUD(state) {
    const p = state.player;
    // Health / hunger panel top-left.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(16, 14, 300, 86, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('❤️ Health', 28, 36);
    bar(110, 24, 190, 16, p.health / 100, PALETTE.health, `${Math.ceil(p.health)}`);
    ctx.fillText('🍖 Hunger', 28, 62);
    bar(110, 50, 190, 16, p.hunger / 100, PALETTE.hunger, `${Math.ceil(p.hunger)}`);
    if (p.hunger < 25) {
      ctx.fillStyle = '#ffb347';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText('Hungry! Eat berries (R)', 28, 88);
    }

    // Day clock top-center.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(VIEW.width / 2 - 220, 14, 440, 52, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    const night = isNight(state);
    ctx.fillText(`${clockLabel(state)} ${night ? '🌙 Night' : '☀️ Day'} • Survive to Day ${WIN_DAY}`, VIEW.width / 2, 36);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(VIEW.width / 2 - 200, 46, 400, 8, 4);
    ctx.fill();
    ctx.fillStyle = night ? '#8fa3ff' : '#ffd23f';
    roundRect(VIEW.width / 2 - 200, 46, 400 * dayProgress(state), 8, 4);
    ctx.fill();

    // Wolves warning top-right.
    let near = 0;
    for (const w of state.wolves) {
      if (Math.hypot(w.x - p.x, w.y - p.y) < 420) near += 1;
    }
    if (near > 0) {
      ctx.fillStyle = 'rgba(120, 20, 20, 0.85)';
      roundRect(VIEW.width - 216, 14, 200, 34, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd2d2';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(`🐺 ${near} ${near === 1 ? 'wolf' : 'wolves'} near!`, VIEW.width - 116, 37);
    }

    // Hotbar bottom-center.
    const rows = hotbarRows(p);
    const slotW = 92;
    const totalW = slotW * rows.length + 8 * (rows.length - 1);
    let sx = VIEW.width / 2 - totalW / 2;
    const sy = VIEW.height - 64;
    for (const row of rows) {
      ctx.fillStyle = PALETTE.hudPanel;
      roundRect(sx, sy, slotW, 50, 8);
      ctx.fill();
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(row.icon, sx + 8, sy + 28);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(row.label, sx + 34, sy + 20);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(`× ${row.count}`, sx + 34, sy + 40);
      sx += slotW + 8;
    }

    // Build menu bottom-left.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(16, VIEW.height - 150, 300, 136, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Build', 28, VIEW.height - 126);
    let by = VIEW.height - 106;
    for (const item of buildMenu()) {
      const affordable = (p.pack.wood || 0) >= (item.cost.wood || 0) && (p.pack.stone || 0) >= (item.cost.stone || 0);
      ctx.fillStyle = affordable ? PALETTE.hudText : PALETTE.hudMuted;
      ctx.font = `13px ${FONT}`;
      const cost = Object.entries(item.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
      ctx.fillText(`[${item.key}] ${item.name} — ${cost}`, 28, by);
      by += 20;
    }
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Campfires keep wolves back.', 28, by + 4);

    // Controls hint bottom-right.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(VIEW.width - 316, VIEW.height - 96, 300, 82, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('WASD move · E gather · Space attack', VIEW.width - 304, VIEW.height - 72);
    ctx.fillText('R eat berry · B/V/C/T build', VIEW.width - 304, VIEW.height - 52);
    ctx.fillText('P pause · M mute', VIEW.width - 304, VIEW.height - 32);

    // Transient center message.
    if (state.messageTimer > 0 && state.message) {
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      const w = ctx.measureText(state.message).width + 32;
      roundRect(VIEW.width / 2 - w / 2, 84, w, 34, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(state.message, VIEW.width / 2, 107);
    }

    // Hurt vignette.
    if (p.hurtFlash > 0) {
      const a = Math.min(0.45, p.hurtFlash * 0.9);
      ctx.strokeStyle = `rgba(229, 83, 75, ${a})`;
      ctx.lineWidth = 26;
      ctx.strokeRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(10, 14, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(VIEW.width / 2 - 340, VIEW.height / 2 - 190, 680, 380, 16);
    ctx.fill();
    ctx.strokeStyle = accent || '#ffd23f';
    ctx.lineWidth = 2;
    roundRect(VIEW.width / 2 - 340, VIEW.height / 2 - 190, 680, 380, 16);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 120);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `17px ${FONT}`;
    let y = VIEW.height / 2 - 70;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 30;
    }
  }

  function draw(state, screen, best) {
    const cam = camera(state);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    drawTiles(state, cam);
    for (const s of state.structures) drawStructure(s, state.time);
    for (const res of state.world.resources) drawResource(res, state.time);
    for (const w of state.wolves) drawWolf(w);
    drawPlayer(state);
    drawFloatersAndParticles(state, cam);
    ctx.restore();

    drawNight(state, cam);
    drawRain(state);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHUD(state);
    }

    if (screen === SCREEN_TITLE) {
      panel('EMBERWOOD SURVIVAL', [
        'Gather by day. Build by dusk.',
        'The wolves come out at night.',
        '',
        'WASD move · E gather · Space attack · R eat a berry',
        'B campfire · V wall · C shelter · T torch',
        '',
        `Survive to the dawn of Day ${WIN_DAY} to win.`,
        '',
        'Press Enter or click to begin',
      ]);
    } else if (screen === SCREEN_PAUSED) {
      panel('PAUSED', [
        'The woods wait for no one.',
        '',
        'Press P or Enter to resume',
      ]);
    } else if (screen === SCREEN_OVER) {
      panel('THE WOODS CLAIM YOU', [
        `You survived to Day ${state.day}.`,
        `Best: Day ${Math.max(best || 0, state.day)}`,
        '',
        'Press Enter to try again',
      ], '#e5534b');
    } else if (screen === SCREEN_WIN) {
      panel('YOU SURVIVED! 🌲', [
        `Dawn of Day ${WIN_DAY} — the ember woods are yours.`,
        `Best: Day ${Math.max(best || 0, state.day)}`,
        '',
        'Press Enter to play again',
      ], '#7ddc7d');
    }
  }

  return { draw, resize };
}
