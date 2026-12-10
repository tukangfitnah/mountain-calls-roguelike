// Gear: what the adventurer carries, and what each piece opens.
// Gear is the game's tactical core: every danger in the pass has a gear
// answer, and every gear piece is found before the danger that needs it,
// so the choice is never "do I have it" but "how do I use it".

export const GEAR = {
  torch: { name: 'Torch', glyph: 'i', blurb: '+3 sight. Wraiths keep their distance.' },
  rope: { name: 'Rope & Piton', glyph: 'r', blurb: 'Cross the crevasse (~).' },
  boots: { name: 'Climbing Boots', glyph: 'b', blurb: 'Cross rubble (*).' },
  dagger: { name: 'Silver Dagger', glyph: 'd', blurb: '+2 damage vs wraiths and the beast.' },
  herbs: { name: 'Herb Pouch', glyph: 'h', blurb: 'Press H: heal 6 HP.' },
  rations: { name: 'Rations', glyph: 'f', blurb: 'Press F: heal 4 HP.' },
};

// Where each gear piece is found: region index and the room it waits in.
export const GEAR_PLACEMENT = [
  { gear: 'torch', region: 0, note: 'A pine torch leans by the trailhead.' },
  { gear: 'boots', region: 2, note: 'Sturdy boots, left by a shepherd.' },
  { gear: 'rope', region: 3, note: 'A coil of rope and a piton, left by a climber.' },
  { gear: 'dagger', region: 5, note: 'A silver dagger glints in a bandit cache.' },
];

export function gearName(id) {
  return GEAR[id].name;
}

export function hasGear(player, id) {
  return player.gear.has(id);
}

export function sightRadius(player, storm) {
  let r = 9;
  if (hasGear(player, 'torch')) r += 3;
  if (storm) r -= 2;
  return Math.max(5, r);
}
