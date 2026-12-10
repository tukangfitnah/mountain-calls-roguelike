// The seed's one quest: recover a relic, break a curse, or drive out a beast.
// The quest is fixed by the seed (seed number mod 3), its target region is
// fixed, and exactly one true clue in the pass names that target. A rumor
// in an earlier region names a wrong region on purpose: following the rumor
// wastes turns, following the clue wins them.

import { regionName } from './regions.js';

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

export function questForSeed(seedNumber) {
  return QUEST_KINDS[seedNumber % 3];
}

export function questTargetRegion(kind) {
  if (kind === 'relic') return 8; // The Summit shrine
  if (kind === 'curse') return 6; // The Cursed Chapel
  return 7; // The Beast's Den
}

export function questTitle(kind) {
  if (kind === 'relic') return 'Recover the Relic';
  if (kind === 'curse') return 'Break the Curse';
  return 'Drive Out the Beast';
}

export function questObjective(kind) {
  if (kind === 'relic') return 'Take the relic from the Summit shrine; carry it home.';
  if (kind === 'curse') return 'Smash the 3 curse-stones in the Chapel; then go home.';
  return 'Slay the Grey Maw in the Den; then go home.';
}

export function questGearHint(kind) {
  if (kind === 'relic') return 'Bring rope for the Frozen Fall crevasse and boots for the scree.';
  if (kind === 'curse') return 'Wraiths guard the stones: a silver dagger wounds them, a torch holds them off.';
  return 'The beast shrugs off dull steel: find the silver dagger in the Wind Gap first.';
}

export function trueClueText(kind) {
  const target = questTargetRegion(kind);
  if (kind === 'relic') {
    return 'TRUE CLUE — “The Sunken Relic sleeps beneath the Summit shrine, region 9. ' +
      'Cross the Frozen Fall with rope, mind the scree with boots.”';
  }
  if (kind === 'curse') {
    return 'TRUE CLUE — “Three curse-stones hum in the Cursed Chapel, region 7. ' +
      'Silver wounds their wraith guards; torchlight holds them back.”';
  }
  return 'TRUE CLUE — “The Grey Maw nests in the Beast\u2019s Den, region 8. ' +
    'No dull blade will bite it — take the silver dagger from the Wind Gap.”';
}

export function rumorText(kind) {
  // A wrong region, deliberately. The rumor names a region that is never
  // the true target, so a player who checks the clue can tell them apart.
  const target = questTargetRegion(kind);
  const wrong = target === 8 ? 4 : target + 1;
  const what = kind === 'relic' ? 'the relic' : kind === 'curse' ? 'the curse-stones' : 'the beast';
  return 'RUMOR — “A traveller swears ' + what + ' waits in ' + regionName(wrong) +
    ', region ' + (wrong + 1) + '. Travellers swear many things.”';
}
