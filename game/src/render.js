// Rendering: the ASCII map on canvas, the HUD in the side panel.
// The map is drawn one character per cell so it reads at a glance; the
// side panel names the seed, the region, the quest, the clue and the gear,
// so every thing the brief requires is on screen in every screenshot.

import { COLS, ROWS, TILE, tileBlocksSight } from './world.js';
import { REGIONS, regionLabel } from './regions.js';
import { questTitle, questObjective } from './quest.js';
import { GEAR, sightRadius } from './gear.js';

const CELL_W = 12;
const CELL_H = 18;
const FONT = '15px "Courier New", monospace';

const TILE_COLORS = {
  [TILE.WALL]: '#5a5a5a',
  [TILE.FLOOR]: '#8a8a8a',
  [TILE.TRAIL]: '#7a7a6a',
  [TILE.TREE]: '#3f8f3f',
  [TILE.RUBBLE]: '#b09a6a',
  [TILE.CREVASSE]: '#5fb4e8',
  [TILE.DOOR]: '#e8c85f',
  [TILE.DOWN]: '#7fe07f',
  [TILE.UP]: '#7fd4e0',
  [TILE.CLUE]: '#ffd94a',
  [TILE.ITEM]: '#ff7fd4',
  [TILE.ALTAR]: '#ffd94a',
};

let canvas = null;
let ctx = null;

export function initRender() {
  canvas = document.getElementById('map');
  canvas.width = COLS * CELL_W;
  canvas.height = ROWS * CELL_H;
  ctx = canvas.getContext('2d');
}

function lineOfSight(map, x0, y0, x1, y1) {
  // Bresenham: a wall or tree between the two cells blocks the view.
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (let n = 0; n < 200; n++) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && tileBlocksSight(map.tiles[y][x])) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

export function drawGame(game) {
  const map = game.maps[game.region];
  const region = REGIONS[game.region];
  const sight = sightRadius(game.player, game.storm);
  const px = game.player.x;
  const py = game.player.y;
  ctx.fillStyle = '#0d0d0d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const seen = game.seen[game.region];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const key = x + ',' + y;
      const d = Math.abs(x - px) + Math.abs(y - py);
      const lit = d <= sight && lineOfSight(map, px, py, x, y);
      if (lit) seen.add(key);
      if (!lit && !seen.has(key)) continue;
      const tile = map.tiles[y][x];
      const cx = x * CELL_W + CELL_W / 2;
      const cy = y * CELL_H + CELL_H / 2;
      if (tile === TILE.FLOOR || tile === TILE.TRAIL) {
        ctx.fillStyle = lit ? region.color : '#4a4a4a';
        ctx.globalAlpha = lit ? 1 : 0.8;
        ctx.fillText(tile, cx, cy);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = lit ? (TILE_COLORS[tile] || '#888') : '#4a4a4a';
        ctx.fillText(tile, cx, cy);
      }
    }
  }
  // Items and clue stones on the floor.
  for (const it of map.items) {
    if (!seen.has(it.x + ',' + it.y)) continue;
    ctx.fillStyle = '#ff7fd4';
    ctx.fillText('!', it.x * CELL_W + CELL_W / 2, it.y * CELL_H + CELL_H / 2);
  }
  if (map.clue && seen.has(map.clue.x + ',' + map.clue.y)) {
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('?', map.clue.x * CELL_W + CELL_W / 2, map.clue.y * CELL_H + CELL_H / 2);
  }
  if (map.altar && seen.has(map.altar.x + ',' + map.altar.y)) {
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('X', map.altar.x * CELL_W + CELL_W / 2, map.altar.y * CELL_H + CELL_H / 2);
  }
  // Enemies, only where lit.
  for (const e of game.enemies) {
    const d = Math.abs(e.x - px) + Math.abs(e.y - py);
    if (d > sight || !lineOfSight(map, px, py, e.x, e.y)) continue;
    ctx.fillStyle = e.color;
    ctx.fillText(e.glyph, e.x * CELL_W + CELL_W / 2, e.y * CELL_H + CELL_H / 2);
  }
  // The adventurer.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold ' + FONT;
  ctx.fillText('@', px * CELL_W + CELL_W / 2, py * CELL_H + CELL_H / 2);
  ctx.font = FONT;
  drawHud(game);
}

export function drawHud(game) {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('hud-seed', 'SEED ' + game.seedStr);
  set('hud-region', 'REGION ' + regionLabel(game.region));
  set('hud-turns', 'TURNS ' + game.turns);
  set('hud-quest', questTitle(game.quest.kind) + ' — ' + questObjective(game.quest.kind));
  set('hud-clue', game.quest.clueFound ? game.quest.clueText : 'CLUE: not found yet — search the Shepherd\u2019s Rest (region 3).');
  set('hud-rumor', game.quest.rumorFound ? game.quest.rumorText : '');
  const hp = game.player.hp;
  const max = game.player.maxHp;
  set('hud-hp', 'HP ' + hp + '/' + max + ' ' + '#'.repeat(Math.max(0, hp)) + '-'.repeat(Math.max(0, max - hp)));
  set('hud-herbs', 'Herbs ' + game.player.herbs + ' (H)   Rations ' + game.player.rations + ' (F)');
  const gearList = [...game.player.gear].map((g) => GEAR[g].name).join(' · ') || 'none yet';
  set('hud-gear', 'GEAR: ' + gearList);
  set('hud-pass', game.storm ? 'PASS: CHANGED — avalanche! The way back is blocked and storm fog closes in.' : 'PASS: OPEN');
  set('hud-objective', game.quest.objectiveDone
    ? 'OBJECTIVE DONE — return to the Foothills altar (region 1) to finish the run.'
    : 'OBJECTIVE: ' + questObjective(game.quest.kind));
  // Threat line: the tactical choice, spelled out where the player looks.
  const near = game.enemies.filter((e) => Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y) <= 2);
  let threat = '';
  if (near.length > 0) {
    const wolves = near.filter((e) => e.type === 'wolf').length;
    threat = 'THREAT: ' + near.map((e) => e.name).join(', ') + '.';
    if (wolves > 1) threat += ' ' + wolves + ' wolves beside you — pack tactics +1 dmg each. Fight in a corridor, or slip away.';
    if (near.some((e) => e.type === 'wraith') && !game.player.gear.has('dagger')) threat += ' Wraiths shrug off dull steel — torchlight holds them off.';
    if (near.some((e) => e.type === 'troll')) threat += ' The troll hits hard but moves every other turn — step past it.';
  }
  set('hud-threat', threat);
  const logEl = document.getElementById('log');
  if (logEl) {
    logEl.innerHTML = '';
    for (const line of game.log.slice(-3)) {
      const div = document.createElement('div');
      div.textContent = line;
      logEl.appendChild(div);
    }
  }
}

export function showOverlay(id) {
  for (const name of ['overlay-title', 'overlay-dead', 'overlay-win', 'overlay-help']) {
    const el = document.getElementById(name);
    if (el) el.style.display = name === id ? 'flex' : 'none';
  }
}

export function hideOverlays() {
  showOverlay(null);
}
