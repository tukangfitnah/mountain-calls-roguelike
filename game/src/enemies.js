// Enemies of the pass and how they think, one turn at a time.
// Every enemy type forces a different answer, and that is the point:
// wolves punish standing in the open (their pack bonus), bandits punish
// rushing a chokepoint, wraiths punish fighting without silver, the troll
// punishes trading blows, and the beast punishes arriving unprepared.

export const ENEMY_TYPES = {
  wolf: { glyph: 'w', name: 'Wolf', hp: 6, dmg: 2, sight: 8, speed: 1, color: '#c9a86a', xp: 0 },
  bandit: { glyph: 'b', name: 'Bandit', hp: 10, dmg: 3, sight: 6, speed: 1, color: '#d98a4a', xp: 0 },
  wraith: { glyph: 'W', name: 'Wraith', hp: 8, dmg: 3, sight: 7, speed: 1, color: '#b48ce0', xp: 0 },
  troll: { glyph: 'T', name: 'Rock Troll', hp: 18, dmg: 5, sight: 5, speed: 2, color: '#9a8f7a', xp: 0 },
  beast: { glyph: 'B', name: 'The Grey Maw', hp: 30, dmg: 6, sight: 10, speed: 1, color: '#e07a5f', xp: 0 },
};

export function spawnEnemy(type, x, y) {
  const t = ENEMY_TYPES[type];
  return { type, glyph: t.glyph, name: t.name, x, y, hp: t.hp, maxHp: t.hp, dmg: t.dmg, sight: t.sight, speed: t.speed, color: t.color, cool: 0 };
}

// Which enemies live in each region, and how many. The count is seeded.
export function regionEncounters(rng, regionIndex) {
  const list = [];
  if (regionIndex === 0) list.push(['wolf', 1 + rng.int(2)]);
  if (regionIndex === 1) list.push(['wolf', 2 + rng.int(2)]);
  if (regionIndex === 2) list.push(['bandit', 1 + rng.int(2)], ['wolf', 1]);
  if (regionIndex === 3) list.push(['troll', 1], ['wolf', 1 + rng.int(2)]);
  if (regionIndex === 4) list.push(['wolf', 2], ['bandit', 1]);
  if (regionIndex === 5) list.push(['bandit', 2 + rng.int(2)]);
  if (regionIndex === 6) list.push(['wraith', 2 + rng.int(2)]);
  if (regionIndex === 7) list.push(['beast', 1], ['wolf', 2]);
  if (regionIndex === 8) list.push(['wraith', 1], ['wolf', 1]);
  return list;
}

// One enemy turn. Returns an array of log lines for what happened.
export function enemyTurn(game, enemy) {
  const lines = [];
  const p = game.player;
  const dist = Math.abs(enemy.x - p.x) + Math.abs(enemy.y - p.y);
  if (enemy.cool > 0) {
    enemy.cool -= 1;
    return lines;
  }
  if (enemy.speed === 2) enemy.cool = 1; // slow creatures act every other turn
  if (dist === 1) {
    attackPlayer(game, enemy, lines);
    return lines;
  }
  // Wraiths will not close with torchlight: they hold at distance 3.
  if (enemy.type === 'wraith' && game.player.gear.has('torch') && dist <= 3) {
    stepAway(game, enemy, p);
    return lines;
  }
  if (dist <= enemy.sight) {
    stepToward(game, enemy, p);
  } else if (game.rng.chance(0.3)) {
    wander(game, enemy);
  }
  return lines;
}

function attackPlayer(game, enemy, lines) {
  let dmg = enemy.dmg + game.rng.int(2);
  // Pack tactics: each extra wolf beside the player adds +1.
  if (enemy.type === 'wolf') {
    const pack = game.enemies.filter((e) => e.type === 'wolf' &&
      Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y) === 1).length;
    if (pack > 1) dmg += pack - 1;
  }
  game.player.hp -= dmg;
  lines.push(enemy.name + ' bites for ' + dmg + ' HP.' + (enemy.type === 'wolf' && dmg > enemy.dmg + 1 ? ' Pack tactics!' : ''));
}

function stepToward(game, enemy, p) {
  const map = game.maps[game.region];
  const options = [
    { x: enemy.x + Math.sign(p.x - enemy.x), y: enemy.y },
    { x: enemy.x, y: enemy.y + Math.sign(p.y - enemy.y) },
  ];
  // Prefer the axis with the bigger gap, break ties by seed.
  if (Math.abs(p.y - enemy.y) > Math.abs(p.x - enemy.x)) options.reverse();
  if (game.rng.chance(0.5)) options.reverse();
  for (const o of options) {
    if (canOccupy(game, map, o.x, o.y, enemy)) {
      enemy.x = o.x;
      enemy.y = o.y;
      return;
    }
  }
}

function stepAway(game, enemy, p) {
  const map = game.maps[game.region];
  const options = [
    { x: enemy.x - Math.sign(p.x - enemy.x), y: enemy.y },
    { x: enemy.x, y: enemy.y - Math.sign(p.y - enemy.y) },
  ];
  for (const o of options) {
    if (canOccupy(game, map, o.x, o.y, enemy)) {
      enemy.x = o.x;
      enemy.y = o.y;
      return;
    }
  }
}

function wander(game, enemy) {
  const map = game.maps[game.region];
  const dx = game.rng.int(3) - 1;
  const dy = dx === 0 ? game.rng.int(3) - 1 : 0;
  if (canOccupy(game, map, enemy.x + dx, enemy.y + dy, enemy)) {
    enemy.x += dx;
    enemy.y += dy;
  }
}

export function canOccupy(game, map, x, y, self) {
  if (x < 1 || y < 1 || x >= map.tiles[0].length - 1 || y >= map.tiles.length - 1) return false;
  const tile = map.tiles[y][x];
  if (tile === '#' || tile === 't' || tile === '~' || tile === '*') return false;
  if (game.player.x === x && game.player.y === y) return false;
  for (const e of game.enemies) {
    if (e !== self && e.x === x && e.y === y) return false;
  }
  return true;
}
