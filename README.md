# aurora-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/baron23324458/aurora-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/baron23324458/aurora-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Aurora Curling — Ember vs Glacier.** A complete top-down curling championship
under the northern lights: call guard / draw / freeze / takeout, ride the
handle curl, and sweep the stone home with two animated sweepers and a brush
trail polished into the ice. Real rules throughout — hammer, free-guard zone,
hog line, blank ends, extra end on a tie — against a Glacier skip AI at three
strengths (Club / Pro / World), or two players hot-seat. Synthesised arena
sound (granite clack, broom swish, stone rumble, crowd), a house-cam inset, a
live aim preview, per-end scoring, a broadcast commentary ticker, changing ice
conditions every end (keen / standard / heavy), dynamic camera zooms on the
house, and a three-rung tournament ladder (Rookie Rink → Aurora Semifinal →
Championship Final, press L), a career league table of eight clubs (press C),
a seeded daily challenge with a gold target (press V), training drills, skip
portraits, a broadcast jumbotron, and three rink themes — Aurora Night,
Volcano Caldera, and Glacier Dawn (press Y). Pure static files, no network, no
libraries: canvas + WebAudio only.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

Controls: mouse aims the broom spot, ↑↓ sets weight, ←→ sets curl,
SPACE/Enter delivers, hold S (or the mouse) to sweep, G/R/F/T pick a shot
call, M mutes, E changes match length on the title screen.

`node main.ts` (Node 22) writes `game/`, `screenshots/` and `dossier.json`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) using the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=m34anskv&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
