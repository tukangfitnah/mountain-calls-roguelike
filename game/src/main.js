// When the Mountain Calls: the game itself.
// One adventurer (@) crosses nine seeded regions of a mountain pass, one
// keyboard turn at a time. Each seed sets one quest — relic, curse or
// beast — a true clue points the way, gear gates the dangers, and when the
// quest is done and the adventurer turns home, the pass changes behind
// them. Death ends the run.
//
// ?seed=TEXT fixes the run. ?shot=title|play|return|end stages that scene
// for a screenshot instead of running the loop, paints it twice and sets
// window.__shotReady.

import { makeRng, hashSeed } from './rng.js';
import { buildRegionMap, isWalkable, TILE, COLS, ROWS } from './world.js';
import { REGIONS, regionLabel } from './regions.js';
import { questForSeed, questTargetRegion, questTitle, questObjective, questGearHint, trueClueText, rumorText } from './quest.js';
import { GEAR, GEAR_PLACEMENT, sightRadius } from './gear.js';
import { regionEncounters, spawnEnemy, enemyTurn } from './enemies.js';
import { playerAttack, useHerb, useRation } from './combat.js';
import { initRender, drawGame, showOverlay, hideOverlays } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

export const DEFAULT_SEED = 'MOUNTAIN-7';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = params.get('seed');

function randomFloorTile(map, rng, avoid) {
  for (let tries = 0; tries < 200; tries++) {
    const room = rng.pick(map.rooms);
    const x = rng.range(room.x + 1, room.x + room.w - 2);
    const y = rng.range(room.y + 1, room.y + room.h - 2);
    const tile = map.tiles[y][x];
    if (tile !== TILE.FLOOR && tile !== TILE.TRAIL) continue;
    if (map.upPos && Math.abs(x - map.upPos.x) + Math.abs(y - map.upPos.y) < 2) continue;
    if (map.downPos && Math.abs(x - map.downPos.x) + Math.abs(y - map.downPos.y) < 2) continue;
    if (avoid && Math.abs(x - avoid.x) + Math.abs(y - avoid.y) < 3) continue;
    return { x, y };
  }
  return { x: map.rooms[0].cx, y: map.rooms[0].cy };
}

export function createGame(seedStr) {
  const rng = makeRng(seedStr);
  const seedNumber = hashSeed(seedStr);
  const kind = questForSeed(seedNumber);
  const game = {
    seedStr,
    seedNumber,
    rng,
    region: 0,
    maps: [],
    regionEnemies: [],
    enemies: [],
    seen: [],
    player: {
      x: 0, y: 0, hp: 20, maxHp: 20,
      gear: new Set(), herbs: 1, rations: 2,
    },
    quest: {
      kind, targetRegion: questTargetRegion(kind),
      clueFound: false, clueText: '', rumorFound: false, rumorText: '',
      objectiveDone: false, relicTaken: false, beastSlain: false, stonesSmashed: 0,
    },
    turns: 0,
    kills: 0,
    storm: false,
    passChanged: false,
    changedRegions: new Set(),
    visited: new Set([0]),
    phase: 'title',
    log: [],
    outcome: '',
  };
  for (let i = 0; i < 9; i++) {
    const map = buildRegionMap(rng, i);
    map.items = [];
    map.clue = null;
    map.rumor = null;
    map.altar = null;
    map.stones = [];
    game.maps.push(map);
    game.seen.push(new Set());
    game.regionEnemies.push([]);
  }
  // Gear waits in the region before the danger that needs it.
  for (const place of GEAR_PLACEMENT) {
    const map = game.maps[place.region];
    const spot = randomFloorTile(map, rng, null);
    map.items.push({ x: spot.x, y: spot.y, gear: place.gear, note: place.note });
  }
  // The true clue waits in the Shepherd's Rest; a rumor waits in the Pinewood.
  const clueSpot = randomFloorTile(game.maps[2], rng, null);
  game.maps[2].clue = { x: clueSpot.x, y: clueSpot.y };
  const rumorSpot = randomFloorTile(game.maps[1], rng, null);
  game.maps[1].rumor = { x: rumorSpot.x, y: rumorSpot.y };
  // Altars: the Foothills altar (the way home) and the Summit shrine.
  const altarSpot = randomFloorTile(game.maps[0], rng, null);
  game.maps[0].altar = { x: altarSpot.x, y: altarSpot.y };
  const shrineSpot = randomFloorTile(game.maps[8], rng, null);
  game.maps[8].altar = { x: shrineSpot.x, y: shrineSpot.y };
  // Curse-stones in the Chapel, for the curse quest.
  for (let n = 0; n < 3; n++) {
    const spot = randomFloorTile(game.maps[6], rng, null);
    game.maps[6].stones.push({ x: spot.x, y: spot.y, smashed: false });
  }
  // Enemies, region by region.
  for (let i = 0; i < 9; i++) {
    for (const [type, count] of regionEncounters(rng, i)) {
      for (let n = 0; n < count; n++) {
        const spot = randomFloorTile(game.maps[i], rng, i === 0 ? { x: game.maps[0].rooms[0].cx, y: game.maps[0].rooms[0].cy } : null);
        game.regionEnemies[i].push(spawnEnemy(type, spot.x, spot.y));
      }
    }
  }
  // The adventurer starts in the first room of the Foothills.
  const start = game.maps[0].rooms[0];
  game.player.x = start.cx;
  game.player.y = start.cy;
  game.enemies = game.regionEnemies[0];
  log(game, 'You stand at the trailhead. ' + questTitle(kind) + ' — ' + questObjective(kind));
  log(game, 'Find the true clue in the Shepherd\u2019s Rest (region 3). ' + questGearHint(kind));
  return game;
}

export function log(game, line) {
  game.log.push(line);
  if (game.log.length > 40) game.log.splice(0, game.log.length - 40);
}

function changeRegion(game, next) {
  const from = game.region;
  game.regionEnemies[from] = game.enemies;
  game.region = next;
  game.enemies = game.regionEnemies[next];
  const map = game.maps[next];
  if (next > from) {
    game.player.x = map.upPos.x;
    game.player.y = map.upPos.y;
  } else {
    game.player.x = map.downPos.x;
    game.player.y = map.downPos.y;
  }
  if (!game.visited.has(next)) {
    game.visited.add(next);
    log(game, 'Region ' + (next + 1) + '/9 — ' + REGIONS[next].name + '. ' + REGIONS[next].flavor);
  }
  // Turning home with the quest done: the pass changes behind you.
  // Every region re-entered on the way back changes, once each: the
  // first with the avalanche, the rest with storm and fresh wolves.
  if (game.quest.objectiveDone && next < from) {
    changePassRegion(game, !game.storm);
  }
}

function changePassRegion(game, first) {
  if (game.changedRegions.has(game.region)) return;
  game.changedRegions.add(game.region);
  game.storm = true;
  game.passChanged = true;
  const map = game.maps[game.region];
  // Rubble falls across the rooms, never on the passes and never beside
  // the adventurer: the old trail is blocked, the boots still cross it.
  let dropped = 0;
  for (let tries = 0; tries < 120 && dropped < 9; tries++) {
    const room = game.rng.pick(map.rooms);
    const x = game.rng.range(room.x + 1, room.x + room.w - 2);
    const y = game.rng.range(room.y + 1, room.y + room.h - 2);
    const tile = map.tiles[y][x];
    if (tile !== TILE.FLOOR && tile !== TILE.TRAIL) continue;
    if (Math.abs(x - game.player.x) + Math.abs(y - game.player.y) < 4) continue;
    if (map.upPos && x === map.upPos.x && y === map.upPos.y) continue;
    if (map.downPos && x === map.downPos.x && y === map.downPos.y) continue;
    map.tiles[y][x] = TILE.RUBBLE;
    dropped++;
  }
  // Fresh wolves move into the changed pass; the avalanche also brings a bandit.
  const wolfCount = first ? 2 : 1;
  for (let n = 0; n < wolfCount; n++) {
    const spot = randomFloorTile(map, game.rng, game.player);
    game.enemies.push(spawnEnemy('wolf', spot.x, spot.y));
  }
  if (first) {
    const banditSpot = randomFloorTile(map, game.rng, game.player);
    game.enemies.push(spawnEnemy('bandit', banditSpot.x, banditSpot.y));
    log(game, 'AN AVALANCHE THUNDERS BEHIND YOU — the pass has changed!');
    log(game, 'Rubble blocks the old trail. A storm closes in. Wolves move in.');
  } else {
    log(game, 'The storm has changed this stretch of the pass too. Fresh wolves move in.');
  }
}

function tileAt(game, x, y) {
  return game.maps[game.region].tiles[y][x];
}

function enemyAt(game, x, y) {
  return game.enemies.find((e) => e.x === x && e.y === y) || null;
}

function stoneAt(game, x, y) {
  return game.maps[game.region].stones.find((s) => !s.smashed && s.x === x && s.y === y) || null;
}

function onStepTile(game) {
  const map = game.maps[game.region];
  const p = game.player;
  const tile = tileAt(game, p.x, p.y);
  // Pick up gear.
  const itemIdx = map.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (itemIdx >= 0) {
    const item = map.items[itemIdx];
    map.items.splice(itemIdx, 1);
    p.gear.add(item.gear);
    if (item.gear === 'herbs') p.herbs += 1;
    else if (item.gear === 'rations') p.rations += 1;
    else log(game, 'You take the ' + GEAR[item.gear].name + '. ' + GEAR[item.gear].blurb);
    if (item.gear === 'herbs') log(game, 'You gather herbs (+1).');
    if (item.gear === 'rations') log(game, 'You pack rations (+1).');
  }
  // Read the clue or the rumor.
  if (map.clue && map.clue.x === p.x && map.clue.y === p.y && !game.quest.clueFound) {
    game.quest.clueFound = true;
    game.quest.clueText = trueClueText(game.quest.kind);
    log(game, game.quest.clueText);
    map.clue = null;
  }
  if (map.rumor && map.rumor.x === p.x && map.rumor.y === p.y && !game.quest.rumorFound) {
    game.quest.rumorFound = true;
    game.quest.rumorText = rumorText(game.quest.kind);
    log(game, game.quest.rumorText);
    map.rumor = null;
  }
  // Altars and the shrine.
  if (map.altar && map.altar.x === p.x && map.altar.y === p.y) {
    if (game.region === 8 && game.quest.kind === 'relic' && !game.quest.relicTaken) {
      game.quest.relicTaken = true;
      game.quest.objectiveDone = true;
      log(game, 'You lift the SUNKEN RELIC from the shrine. Now carry it home — down to the Foothills altar.');
    } else if (game.region === 0 && game.quest.objectiveDone) {
      endRun(game, true);
      return;
    } else if (game.region === 0) {
      log(game, 'The old altar waits. Your quest is not done — the mountain still calls.');
    }
  }
  // Passes between regions.
  if (tile === TILE.DOWN) changeRegion(game, game.region + 1);
  else if (tile === TILE.UP) changeRegion(game, game.region - 1);
}

function endTurn(game) {
  game.turns += 1;
  for (const enemy of [...game.enemies]) {
    if (game.phase !== 'play') break;
    for (const line of enemyTurn(game, enemy)) log(game, line);
    if (game.player.hp <= 0) {
      endRun(game, false);
      return;
    }
  }
  if (game.player.hp <= 0) endRun(game, false);
}

function endRun(game, won) {
  game.phase = won ? 'win' : 'dead';
  const q = game.quest;
  const summary = 'Seed ' + game.seedStr + ' · ' + questTitle(q.kind) + ' · ' + game.turns + ' turns · ' +
    game.visited.size + '/9 regions · ' + game.kills + ' foes slain';
  if (won) {
    game.outcome = 'THE MOUNTAIN IS QUIET. You carried the quest home. ' + summary;
    log(game, 'VICTORY — ' + game.outcome);
  } else {
    game.outcome = 'YOU DIED in region ' + (game.region + 1) + ' (' + REGIONS[game.region].name + '). The mountain keeps its dead. ' + summary;
    log(game, game.outcome);
  }
  const el = document.getElementById(won ? 'end-win-text' : 'end-dead-text');
  if (el) el.textContent = game.outcome;
  showOverlay(won ? 'overlay-win' : 'overlay-dead');
}

export function tryMove(game, dx, dy) {
  if (game.phase !== 'play') return;
  const p = game.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
  const enemy = enemyAt(game, nx, ny);
  if (enemy) {
    for (const line of playerAttack(game, enemy)) log(game, line);
    if (game.phase === 'play') endTurn(game);
    drawGame(game);
    return;
  }
  const stone = stoneAt(game, nx, ny);
  if (stone) {
    stone.smashed = true;
    game.quest.stonesSmashed += 1;
    log(game, 'You smash a curse-stone (' + game.quest.stonesSmashed + '/3).' +
      (game.quest.stonesSmashed === 3 ? ' THE CURSE BREAKS. Now get home.' : ''));
    if (game.quest.stonesSmashed === 3) game.quest.objectiveDone = true;
    endTurn(game);
    drawGame(game);
    return;
  }
  const tile = tileAt(game, nx, ny);
  if (!isWalkable(tile, p.gear)) {
    if (tile === TILE.CREVASSE) log(game, 'A crevasse blocks the way. You need rope & piton.');
    else if (tile === TILE.RUBBLE) log(game, 'Rubble blocks the way. Climbing boots would cross it.');
    else if (tile === TILE.TREE) log(game, 'Pines block the way.');
    drawGame(game);
    return;
  }
  p.x = nx;
  p.y = ny;
  onStepTile(game);
  if (game.phase === 'play') endTurn(game);
  drawGame(game);
}

export function waitTurn(game) {
  if (game.phase !== 'play') return;
  log(game, 'You wait, listening to the mountain.');
  endTurn(game);
  drawGame(game);
}

export function actHerb(game) {
  if (game.phase !== 'play') return;
  const lines = useHerb(game);
  for (const line of lines) log(game, line);
  if (lines[0].startsWith('You chew')) { endTurn(game); }
  drawGame(game);
}

export function actRation(game) {
  if (game.phase !== 'play') return;
  const lines = useRation(game);
  for (const line of lines) log(game, line);
  if (lines[0].startsWith('You eat')) { endTurn(game); }
  drawGame(game);
}

export function examine(game) {
  if (game.phase !== 'play') return;
  const p = game.player;
  const map = game.maps[game.region];
  const tile = tileAt(game, p.x, p.y);
  let what = 'You stand on ' + (tile === TILE.FLOOR ? 'open ground' : tile === TILE.TRAIL ? 'a worn trail' : tile) + '.';
  const near = game.enemies.filter((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 3);
  if (near.length > 0) what += ' Nearby: ' + near.map((e) => e.name + ' (' + e.hp + ' HP)').join(', ') + '.';
  if (map.altar && Math.abs(map.altar.x - p.x) + Math.abs(map.altar.y - p.y) <= 2) {
    what += game.region === 8 ? ' The shrine hums with old cold.' : ' The old altar waits for a finished quest.';
  }
  log(game, what);
  drawGame(game);
}

export function startRun(game) {
  game.phase = 'play';
  hideOverlays();
  drawGame(game);
}

function runShot(name) {
  initRender();
  const game = stageShot(name, seedParam || DEFAULT_SEED);
  if (game.phase === 'title') showOverlay('overlay-title');
  else if (game.phase === 'win') {
    const el = document.getElementById('end-win-text');
    if (el) el.textContent = game.outcome;
    showOverlay('overlay-win');
  } else if (game.phase === 'dead') {
    const el = document.getElementById('end-dead-text');
    if (el) el.textContent = game.outcome;
    showOverlay('overlay-dead');
  } else hideOverlays();
  drawGame(game);
  // Paint twice, then flag readiness for the screenshot.
  requestAnimationFrame(() => {
    drawGame(game);
    requestAnimationFrame(() => {
      drawGame(game);
      window.__shotReady = true;
    });
  });
}

function runGame() {
  initRender();
  let game = createGame(seedParam || DEFAULT_SEED);
  const titleSeed = document.getElementById('title-seed');
  if (titleSeed) titleSeed.textContent = 'Seed: ' + game.seedStr + ' — Quest: ' + questTitle(game.quest.kind);
  const titleQuest = document.getElementById('title-quest');
  if (titleQuest) titleQuest.textContent = questObjective(game.quest.kind);
  drawGame(game);
  showOverlay('overlay-title');
  const input = createInput({
    onMove: (dx, dy) => tryMove(game, dx, dy),
    onWait: () => waitTurn(game),
    onHerb: () => actHerb(game),
    onRation: () => actRation(game),
    onExamine: () => examine(game),
    onConfirm: () => {
      if (game.phase === 'title') {
        startRun(game);
      } else if (game.phase === 'dead' || game.phase === 'win') {
        game = createGame(game.seedStr);
        startRun(game);
      }
    },
    onNewSeed: () => {
      if (game.phase !== 'title') return;
      const seed = 'MOUNTAIN-' + Math.floor(Math.random() * 900 + 100);
      game = createGame(seed);
      if (titleSeed) titleSeed.textContent = 'Seed: ' + game.seedStr + ' — Quest: ' + questTitle(game.quest.kind);
      if (titleQuest) titleQuest.textContent = questObjective(game.quest.kind);
      drawGame(game);
    },
    onHelp: () => {
      const help = document.getElementById('overlay-help');
      if (help) help.style.display = help.style.display === 'flex' ? 'none' : 'flex';
    },
  });
  // Keep the input object alive; the handlers above close over `game`.
  void input;
}

if (shotName) runShot(shotName);
else runGame();
