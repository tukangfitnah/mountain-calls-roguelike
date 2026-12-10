// Combat: bump to attack, seeded dice, gear-gated damage.
// The player attacks by moving into an enemy. Damage is 3–5, +2 with the
// silver dagger against wraiths and the beast, +1 against anything else
// once the dagger is carried. Wraiths take only 1 damage from a dull
// blade: without silver (or torchlight to slip past) the Chapel is a wall.

export function playerAttack(game, enemy) {
  const lines = [];
  const silver = game.player.gear.has('dagger');
  let dmg = 3 + game.rng.int(3);
  if (silver) dmg += enemy.type === 'wraith' || enemy.type === 'beast' ? 2 : 1;
  if (enemy.type === 'wraith' && !silver) {
    dmg = 1;
    lines.push('Your dull blade barely bites the wraith (1 HP). Silver would wound it.');
  }
  enemy.hp -= dmg;
  lines.push('You strike the ' + enemy.name + ' for ' + dmg + ' HP.');
  if (enemy.hp <= 0) {
    game.kills += 1;
    lines.push('The ' + enemy.name + ' falls.' + deathDrop(game, enemy));
    game.enemies = game.enemies.filter((e) => e !== enemy);
    if (enemy.type === 'beast') {
      game.quest.beastSlain = true;
      game.quest.objectiveDone = true;
      lines.push('THE GREY MAW IS DRIVEN OUT. The pass is yours — now get home.');
    }
  }
  return lines;
}

function deathDrop(game, enemy) {
  // Bandits carry rations, wraiths leave a herb, the troll leaves a herb.
  // Drops go straight to the pack: no inventory Tetris, the choice is
  // when to spend them.
  if (enemy.type === 'bandit' && game.rng.chance(0.6)) {
    game.player.rations += 1;
    return ' It carried rations (+1).';
  }
  if ((enemy.type === 'wraith' || enemy.type === 'troll') && game.rng.chance(0.5)) {
    game.player.herbs += 1;
    return ' It leaves a herb (+1).';
  }
  return '';
}

export function useHerb(game) {
  if (game.player.herbs <= 0) return ['No herbs left.'];
  if (game.player.hp >= game.player.maxHp) return ['Already at full health.'];
  game.player.herbs -= 1;
  game.player.hp = Math.min(game.player.maxHp, game.player.hp + 6);
  return ['You chew a bitter herb. +6 HP.'];
}

export function useRation(game) {
  if (game.player.rations <= 0) return ['No rations left.'];
  if (game.player.hp >= game.player.maxHp) return ['Already at full health.'];
  game.player.rations -= 1;
  game.player.hp = Math.min(game.player.maxHp, game.player.hp + 4);
  return ['You eat trail rations. +4 HP.'];
}
