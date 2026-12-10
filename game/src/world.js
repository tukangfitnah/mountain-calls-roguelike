// Map generation for one region of the pass.
// A region is a grid of ASCII tiles: rooms joined by corridors, with a
// down-pass (>) to the next region and an up-pass (<) to the previous one.
// Hazards are placed by region theme: trees in the Pinewood, rubble on the
// Scree Slope, a crevasse across the Frozen Fall, wraith ground at the
// Chapel. Generation is seeded, so a seed always draws the same map.

import { REGIONS } from './regions.js';

export const COLS = 72;
export const ROWS = 30;

export const TILE = {
  WALL: '#',
  FLOOR: '.',
  TRAIL: ',',
  TREE: 't',
  RUBBLE: '*',
  CREVASSE: '~',
  DOOR: '+',
  DOWN: '>',
  UP: '<',
  CLUE: '?',
  ITEM: '!',
  ALTAR: 'X',
};

export function buildRegionMap(rng, regionIndex) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    tiles.push(new Array(COLS).fill(TILE.WALL));
  }
  const rooms = [];
  const roomCount = 8 + rng.int(4);
  for (let n = 0; n < roomCount; n++) {
    const w = rng.range(8, 14);
    const h = rng.range(6, 10);
    const x = rng.range(2, COLS - w - 2);
    const y = rng.range(2, ROWS - h - 2);
    const room = { x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) };
    for (let ry = y; ry < y + h; ry++) {
      for (let rx = x; rx < x + w; rx++) {
        tiles[ry][rx] = rng.chance(0.12) ? TILE.TRAIL : TILE.FLOOR;
      }
    }
    rooms.push(room);
  }
  // Connect rooms in a chain, plus one loop corridor so the way back
  // is never a single chokepoint.
  for (let i = 1; i < rooms.length; i++) {
    carveCorridor(tiles, rooms[i - 1], rooms[i], rng);
  }
  if (rooms.length > 3) {
    carveCorridor(tiles, rooms[0], rooms[rooms.length - 1], rng);
  }
  // Theme hazards.
  const theme = regionIndex;
  if (theme === 1) scatter(tiles, rooms, rng, TILE.TREE, 14);
  if (theme === 3) scatter(tiles, rooms, rng, TILE.RUBBLE, 12);
  if (theme === 4) carveCrevasse(tiles, rng);
  if (theme === 5) scatter(tiles, rooms, rng, TILE.RUBBLE, 6);
  if (theme === 6) scatter(tiles, rooms, rng, TILE.TRAIL, 20);
  // Passes: up-pass in the first room, down-pass in the last room,
  // except region 1 (no up) and region 9 (no down).
  const upPos = regionIndex > 0 ? { x: rooms[0].cx, y: rooms[0].cy } : null;
  const downPos = regionIndex < 8 ? { x: rooms[rooms.length - 1].cx, y: rooms[rooms.length - 1].cy } : null;
  if (upPos) tiles[upPos.y][upPos.x] = TILE.UP;
  if (downPos) tiles[downPos.y][downPos.x] = TILE.DOWN;
  return { tiles, rooms, upPos, downPos };
}

function carveCorridor(tiles, a, b, rng) {
  let x = a.cx;
  let y = a.cy;
  const horizFirst = rng.chance(0.5);
  const carveH = () => {
    while (x !== b.cx) {
      tiles[y][x] = TILE.FLOOR;
      x += Math.sign(b.cx - x);
    }
  };
  const carveV = () => {
    while (y !== b.cy) {
      tiles[y][x] = TILE.FLOOR;
      y += Math.sign(b.cy - y);
    }
  };
  if (horizFirst) { carveH(); carveV(); } else { carveV(); carveH(); }
  tiles[b.cy][b.cx] = TILE.FLOOR;
}

function scatter(tiles, rooms, rng, tile, count) {
  for (let n = 0; n < count; n++) {
    const room = rng.pick(rooms);
    const x = rng.range(room.x + 1, room.x + room.w - 2);
    const y = rng.range(room.y + 1, room.y + room.h - 2);
    if (tiles[y][x] === TILE.FLOOR) tiles[y][x] = tile;
  }
}

function carveCrevasse(tiles, rng) {
  // A vertical crack across the middle third of the map. The rope gear
  // is the only way over; the corridor detour stays open below it.
  const x = rng.range(28, 44);
  for (let y = 4; y < ROWS - 8; y++) {
    if (tiles[y][x] === TILE.FLOOR || tiles[y][x] === TILE.TRAIL) tiles[y][x] = TILE.CREVASSE;
  }
}

export function isWalkable(tile, gear) {
  if (tile === TILE.WALL || tile === TILE.TREE) return false;
  if (tile === TILE.CREVASSE) return gear.has('rope');
  if (tile === TILE.RUBBLE) return gear.has('boots');
  return true;
}

export function tileBlocksSight(tile) {
  return tile === TILE.WALL || tile === TILE.TREE;
}
