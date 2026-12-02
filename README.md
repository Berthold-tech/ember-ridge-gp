# Ember Ridge GP

[![Ember Ridge GP](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/Berthold-tech/ember-ridge-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/Berthold-tech/ember-ridge-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A pseudo-3D sunset sprint across the red mesa. Three laps, eight cars, one
ridge: brake late into the Canyon Hairpins, ride the slipstream down the
Sunset Straight, and hold the racing line over the Ember Descent. Pick your
car — the balanced Falcon GT, the top-speed Viper X, or the grippy Bison 4x4 —
and chase the field from 8th to 1st.

## How to play

- **Drive:** ↑ accelerate, ↓ brake, ← → steer (WASD works too). Mouse clicks
  the menu buttons.
- **Corners:** brake early — the hairpins punish late braking, and the desert
  off the road is slow and dusty.
- **Slipstream:** tuck in right behind a rival to gain speed and slingshot past.
- **Race:** 3 laps. The field rubber-bands, so it stays close the whole race.
- **Finish:** cross the gantry after lap 3 for your time and best lap.
- **Keys:** ENTER start · R restart · P pause · M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no audio files: all art is drawn
procedurally on canvas and all sound is synthesised with WebAudio.

Screenshots in `screenshots/` are staged deterministically: open
`game/index.html` with `?shot=action|start|battle|finish&seed=1` to reproduce
each one exactly. `shots.json` lists the four shots in order (cover first).
