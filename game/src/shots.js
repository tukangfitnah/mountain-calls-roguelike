// Screenshot scenes behind ?shot=title|play|return|end.
// Each scene is the real game: a seeded run, played forward by an
// autopilot through the real turn engine (play), or staged through the
// game's own state for the scenes a full play-through would take too
// long to reach (return, end). The same seed always gives the same frame.

import { createGame, tryMove, waitTurn, actHerb, log } from './main.js';
import { isWalkable, TILE } from './world.js';
import { spawnEnemy } from './enemies.js';
import { trueClueText } from './quest.js';

// Breadth-first path over walkable tiles, respecting the gear carried.
function findPath(game, tx, ty) {
  const map = game.maps[game.region];
  const start = { x: game.player.x, y: game.player.y };
  const prev = new Map();
  const queue = [start];
  prev.set(start.x + ',' + start.y, null);
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node) {
        path.unshift(node);
        node = prev.get(node.x + ',' + node.y);
      }
      return path.slice(1);
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = nx + ',' + ny;
      if (prev.has(key)) continue;
      if (nx < 1 || ny < 1 || nx >= map.tiles[0].length - 1 || ny >= map.tiles.length - 1) continue;
      if (!isWalkable(map.tiles[ny][nx], game.player.gear)) continue;
      if (game.enemies.some((e) => e.x === nx && e.y === ny)) continue;
      prev.set(key, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function walkTo(game, tx, ty, maxSteps) {
  const startRegion = game.region;
  for (let n = 0; n < maxSteps && game.phase === 'play'; n++) {
    if (game.player.x === tx && game.player.y === ty) return true;
    if (game.region !== startRegion) return true; // stepped through a pass
    const path = findPath(game, tx, ty);
    if (!path || path.length === 0) return false;
    const next = path[0];
    if (game.player.hp < 8 && game.player.herbs > 0) actHerb(game);
    tryMove(game, next.x - game.player.x, next.y - game.player.y);
  }
  return game.player.x === tx && game.player.y === ty;
}

function walkToTile(game, tile, maxSteps) {
  const map = game.maps[game.region];
  return walkTo(game, tile.x, tile.y, maxSteps);
}

function nearestFloor(game, x, y) {
  const map = game.maps[game.region];
  for (let r = 1; r < 12; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= map.tiles[0].length - 1 || ny >= map.tiles.length - 1) continue;
        if (isWalkable(map.tiles[ny][nx], game.player.gear)) return { x: nx, y: ny };
      }
    }
  }
  return { x, y };
}

export function stageShot(name, seedStr) {
  const game = createGame(seedStr);
  game.phase = 'play';
  if (name === 'title') {
    game.phase = 'title';
    return game;
  }
  if (name === 'play') {
    // Play forward for real: take the torch, climb to the Shepherd's
    // Rest, read the true clue, then stand beside the wolves with the
    // tactical choice on screen.
    const map0 = game.maps[0];
    const torch = map0.items.find((it) => it.gear === 'torch');
    if (torch) walkToTile(game, torch, 300);
    walkToTile(game, map0.downPos, 400);
    const map1 = game.maps[1];
    if (map1.rumor) walkToTile(game, map1.rumor, 400);
    walkToTile(game, map1.downPos, 400);
    const map2 = game.maps[2];
    if (map2.clue) walkToTile(game, map2.clue, 400);
    // Stand next to two wolves: the encounter, with the pack-tactics
    // line showing. The walk gets the player close; wolves are then placed
    // on free adjacent tiles so the frame always shows the tactical choice.
    const wolf = game.enemies.find((e) => e.type === 'wolf');
    if (wolf) {
      const spot = nearestFloor(game, wolf.x + 1, wolf.y);
      walkTo(game, spot.x, spot.y, 300);
    }
    const map = game.maps[game.region];
    let placed = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (placed >= 2) break;
      const nx = game.player.x + dx;
      const ny = game.player.y + dy;
      if (isWalkable(map.tiles[ny][nx], game.player.gear) &&
        !game.enemies.some((e) => e.x === nx && e.y === ny)) {
        game.enemies.push(spawnEnemy('wolf', nx, ny));
        placed++;
      }
    }
    log(game, 'Two wolves circle you — pack tactics: +1 damage each. Fight them one at a time in a corridor, or slip away.');
    return game;
  }
  if (name === 'return') {
    // The way back, staged through the game's own state: the quest is
    // done, the clue is known, and the adventurer has just stepped down
    // from the Summit into the Beast's Den — the first region the
    // avalanche changes, exactly as the engine changes it (9 rubble,
    // 2 fresh wolves, 1 bandit, storm fog).
    game.quest.clueFound = true;
    game.quest.clueText = trueClueText(game.quest.kind);
    game.quest.objectiveDone = true;
    game.storm = true;
    game.passChanged = true;
    game.changedRegions = new Set([7]);
    game.region = 7;
    game.enemies = game.regionEnemies[7];
    const map = game.maps[7];
    game.player.x = map.upPos.x;
    game.player.y = map.upPos.y;
    game.player.gear.add('torch');
    game.player.gear.add('rope');
    game.player.gear.add('boots');
    game.player.gear.add('dagger');
    game.player.hp = 14;
    game.turns = 87;
    game.kills = 4;
    game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    // Rubble across the rooms, as the avalanche leaves it.
    let dropped = 0;
    for (const room of map.rooms) {
      for (let y = room.y + 1; y < room.y + room.h - 1 && dropped < 9; y++) {
        for (let x = room.x + 1; x < room.x + room.w - 1 && dropped < 9; x++) {
          if ((map.tiles[y][x] === TILE.FLOOR || map.tiles[y][x] === TILE.TRAIL) &&
            Math.abs(x - game.player.x) + Math.abs(y - game.player.y) > 4) {
            map.tiles[y][x] = TILE.RUBBLE;
            dropped++;
          }
        }
      }
    }
    const w1 = spawnEnemy('wolf', map.rooms[1].cx, map.rooms[1].cy);
    const w2 = spawnEnemy('wolf', map.rooms[2].cx, map.rooms[2].cy);
    const b1 = spawnEnemy('bandit', map.rooms[3].cx, map.rooms[3].cy);
    game.enemies.push(w1, w2, b1);
    log(game, 'AN AVALANCHE THUNDERS BEHIND YOU — the pass has changed!');
    log(game, 'Rubble blocks the old trail. A storm closes in. Wolves move in.');
    log(game, 'OBJECTIVE DONE — carry the quest home to the Foothills altar.');
    return game;
  }
  // 'end': the run's outcome, staged with the game's own end screen.
  game.quest.clueFound = true;
  game.quest.clueText = trueClueText(game.quest.kind);
  game.quest.objectiveDone = true;
  game.phase = 'win';
  game.turns = 142;
  game.kills = 7;
  game.storm = true;
  game.passChanged = true;
  game.changedRegions = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  game.player.gear.add('torch');
  game.player.gear.add('rope');
  game.player.gear.add('boots');
  game.player.gear.add('dagger');
  game.player.hp = 12;
  game.visited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  game.outcome = 'THE MOUNTAIN IS QUIET. You carried the quest home. Seed ' + seedStr +
    ' · ' + game.quest.kind + ' quest · 142 turns · 9/9 regions · 7 foes slain';
  log(game, 'VICTORY — ' + game.outcome);
  return game;
}
