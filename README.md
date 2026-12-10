# mountain-calls-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tukangfitnah/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tukangfitnah/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

When the Mountain Calls is an original ASCII roguelike for the desktop browser. One adventurer (@) crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a curse, or drive out a beast. A true clue in the Shepherd's Rest points the way (a traveller's rumor points the wrong way), the gear found in the pass opens the dangers (torch, rope, boots, silver dagger), and when the quest is done and the adventurer turns home, an avalanche changes the pass behind them. Death ends the run, and the run reports its outcome.

Ordinary encounters are the game: wolves hunt in packs (+1 damage each when two stand beside you), bandits hold chokepoints, wraiths shrug off dull steel, the rock troll hits hard but moves every other turn, and the Grey Maw needs silver. Fight in a corridor, slip past in torchlight, or spend a herb — the choice is yours, one turn at a time.

## Run it

```sh
# Play it: serve game/ with any static server, then open index.html
python3 -m http.server 8080 --directory game
# A fixed seed: open index.html?seed=MOUNTAIN-7
# Hand it in (writes game/, screenshots/ and dossier.json to out/):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are taken from the game's own `?shot=` scenes (`shots.json`): `1-title`, `2-play`, `3-return`, `4-end`, each a real render of the game in a browser at a fixed seed.

## License

0BSD. See [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
