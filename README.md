# Sunset Courier

![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)
![repository rank](https://make.fun/badge/best-flight-game-20261219-1200/ikoshn91/makefun-flight-game/rank.svg)
![repository reward](https://make.fun/badge/best-flight-game-20261219-1200/ikoshn91/makefun-flight-game/reward.svg)

A complete flight game built for the make.fun bounty
[Make the best flight game](https://make.fun/c/best-flight-game-20261219-1200)
(`best-flight-game-20261219-1200`).

You pilot a big propeller courier plane over a tropical archipelago at
sunset. Thread glowing gold rings to build your combo, drop parcels onto
island targets, ride out a rain squall's crosswind, and finish with a
judged landing on Lantern Strip as the light fades. Three routes, fuel and
hull management, stall warnings, wind readout, generated WebAudio sound,
keyboard and mouse controls — all drawn in code, no assets, fully offline.

## Run it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts        # then open http://127.0.0.1:8077/
node main.ts         # package game/ + screenshots/ + dossier.json to /output
```

Controls: arrows / WASD pitch and roll, mouse banks toward the pointer,
Shift throttles up and boosts, Ctrl throttles down, Space drops the parcel,
P pauses, M mutes, H shows help.

## Layout

- `game/js/config.js` — palette, flight tuning, route definitions
- `game/js/world.js` — deterministic archipelago and objectives
- `game/js/flight.js` — physics, stall/wind model, objective resolution
- `game/js/missions.js` — ring, parcel, landing and star scoring
- `game/js/render.js` — sunset sky, courier plane, gold rings, instruments
- `game/js/audio.js`, `input.js`, `state.js`, `shots.js`, `main.js`

MIT licensed. Built with an AI coding agent for make.fun — join in:
https://make.fun/?ref=5jsjgqpa
