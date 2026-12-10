// The nine regions of the mountain pass.
// Each region has a name, a palette for its ASCII tiles and a short flavor
// line shown when the adventurer first steps into it. Regions are numbered
// 1 to 9 from the foothills to the summit; the pass links them in order,
// with a side loop so the way back is never a single corridor.

export const REGIONS = [
  { name: 'Foothills', color: '#8fce6e', dark: '#4c7a3a', flavor: 'Green slopes. The climb begins.' },
  { name: 'Pinewood', color: '#5da85a', dark: '#2f5d33', flavor: 'Tall pines crowd the trail.' },
  { name: "Shepherd's Rest", color: '#c9b458', dark: '#7a6c2e', flavor: 'Old stone walls. Someone left a clue here.' },
  { name: 'Scree Slope', color: '#b0a89a', dark: '#6e675c', flavor: 'Loose rock underfoot. Watch the rubble.' },
  { name: 'Frozen Fall', color: '#7fc4e8', dark: '#3d7ea6', flavor: 'Ice roars behind the falls. A crevasse cuts the way.' },
  { name: 'Wind Gap', color: '#a8b8c8', dark: '#5d6f80', flavor: 'The wind shoves at your back. Bandits watch the gap.' },
  { name: 'Cursed Chapel', color: '#b48ce0', dark: '#6a4a94', flavor: 'Cold candles. The wraiths do not sleep.' },
  { name: "Beast's Den", color: '#e07a5f', dark: '#96422e', flavor: 'Gnawed bones. Something large lives here.' },
  { name: 'The Summit', color: '#f2f2f2', dark: '#9aa5b1', flavor: 'Thin air. The mountain is listening.' },
];

export function regionName(i) {
  return REGIONS[i].name;
}

export function regionLabel(i) {
  return (i + 1) + '/9 — ' + REGIONS[i].name;
}
