# Momo Express

A 3D delivery game for the browser. Pick up ten hot momos in Kathmandu and ride them across Nepal, all the way to the top of Mount Everest, before they go cold.

Built with [Three.js](https://threejs.org) and [Vite](https://vite.dev). Every model, map, icon and sound is made in code, so there are no image or audio files to load.

**[Play it now](https://momo-express-nu.vercel.app)**

## The game

- **Ten maps**: Kathmandu, Chitwan, Pokhara, Ghandruk in the rain, Kathmandu by night, Upper Mustang, Namche Bazaar, Base Camp, the Khumbu Icefall by moonlight, and the whole way up Everest.
- **Levels without end**: after Everest, level 11 and up are generated. Each has its own route, places, weather, customer and special order, gets a little harder, and is the same for every player.
- **Three stars per map**: deliver, keep 8 momos, arrive at 65° or hotter. Everest opens with 15 stars.
- **Six vehicles** to buy, from a city scooter to a yak and a rocket scooter, plus four upgrades and eight paint colours.
- **On the road**: tea warms the momos, chillies boost, scarves block a crash, magnets pull in coins, ramps jump over trouble, near misses pay, and the horn clears animals.
- **Fifteen badges** with cash rewards. Progress is saved in the browser.

| Action   | Keyboard            | Touch          | Gamepad             |
| -------- | ------------------- | -------------- | ------------------- |
| Steer    | Left / Right or A D | Arrow buttons  | Left stick or D-pad |
| Speed up | Up or W             | Automatic      | A or right trigger  |
| Brake    | Down or S           | Down button    | B or left trigger   |
| Horn     | Space or H          | Horn button    | X or Y              |
| Pause    | P or Esc            | Pause button   |                     |
| Restart  | R                   | Restart button |                     |

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

| Command                   | What it does                                          |
| ------------------------- | ----------------------------------------------------- |
| `npm run build`           | Production build in `dist/`                           |
| `npm run preview`         | Serve that build locally                              |
| `npm test`                | Rules, economy, saves, maps and automatic test riders |
| `npm run format`          | Format the code with Prettier                         |
| `node scripts/balance.js` | Show how test riders do on each map                   |

## Deploy to Vercel

1. In Vercel, choose **Add New > Project** and import this repository.
2. Keep the detected settings. `vercel.json` already sets the framework, build command, output folder and cache headers.
3. Press **Deploy**. Later pushes to `main` deploy on their own.

There are no environment variables and no server.

## Folders

```
index.html          Page shell and loading screen
public/             Icons and web app manifest
scripts/            Balance report
tests/              Node test runner suites and the automatic rider
src/
  main.js           Entry point
  app.js            Screens, saves and the main loop
  config/           Maps, biomes, vehicles, upgrades, badges (plain data)
  core/             Maths, renderer, input, sound, saves
  game/             Rules (run, course, economy) and the views that draw them
  models/           Everything built from shapes: people, animals, vehicles, houses
  world/            Road, terrain, scenery, sky, weather, particles
  ui/               HUD, menu screens, icons, map artwork
  styles/           Base, screens, HUD
```

`game/run.js` holds all the rules and knows nothing about drawing, which is what lets the tests ride whole maps in milliseconds.

### Levels after Everest

`src/config/endless.js` builds them from the level number. Change the places, special orders or difficulty there. `node scripts/balance.js 47` shows how test riders do on level 47.

### Add a map

Add an entry to `src/config/levels.js`: a list of road segments (biome, length, name), a customer, the weather and the pay. The map screen shows ten levels a page, so an eleventh entry also needs a spot in `src/ui/map-art.js` and a stop in `src/config/endless.js`. Give it a picture in `src/ui/icons.js`, then run `node scripts/balance.js` to check the difficulty.
