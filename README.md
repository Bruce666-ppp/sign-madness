# SIGN MADNESS · 疯狂签名会 · 瘋狂簽名會

## [▶ Play SIGN MADNESS in your browser](https://bruce666-ppp.github.io/sign-madness/)

**Draw anything. Fans love everything. Chaos guaranteed.**

[![SIGN MADNESS title screen](docs/home.jpg)](https://bruce666-ppp.github.io/sign-madness/)

## Game overview

You're the celebrity at a very strange autograph event. A fan hands you a family heirloom. Give it a moustache, write your name, or leave it untouched. The next surprise is what happens on the other side of the table.

## Live demo

[Open the signing event](https://bruce666-ppp.github.io/sign-madness/). Choose a stage name, enter the hall and tap the object in the fan's hands. Draw with a mouse, pen or finger. **Clear** removes ink, **×** puts the object back with the ink intact and **Done!** hands it over. Blank submissions count too. Refresh to start over.

A WebGL 2 browser with graphics acceleration is recommended. On phones, try portrait orientation.

## Features

- An endless first-person queue with synthesized sound effects, a mute toggle and a one-time hint.
- Procedural fans with different hair, features, proportions, clothes, glasses, caps and earrings.
- A personalized A4 sheet (40%), a white shirt (30%), a framed landscape (15%) and a porcelain vase (15%).
- Six inks and three pen widths. Ray hits on the mesh supply texture coordinates, including on the curved vase. Only the visible side is reachable.
- Fans jump, faint, burst into tears, kneel or get escorted away. Two guards lift fainting fans. Each shuffled set uses all five reactions and avoids an immediate repeat across sets.
- Simplified Chinese, Hong Kong Traditional Chinese with spoken Cantonese dialogue, and English. Switch during a drawing or reaction.

## Screenshots

| At the table | Drawing on the canvas |
| --- | --- |
| ![A fan presents a framed landscape](docs/wait.jpg) | ![Red ink on the original landscape](docs/signed-art.jpg) |
| **Jumping for joy** | **On their knees** |
| ![A fan jumps with a signed item](docs/react-jump.jpg) | ![A fan kneels in gratitude](docs/react-kneel.jpg) |

[See the portrait drawing controls on the vase](docs/mobile-vase.jpg). Gameplay screenshots use simulated pen strokes from the local test suite.

## Tech stack

TypeScript, Vite, Three.js, WebGL 2, Canvas 2D, Web Audio, Pointer Events and CSS. The title illustration is static. The hall, queue, guards, desk, props and signable surfaces are runtime geometry. The renderer uses a stepped lighting ramp, rim lighting, outline shells, batched geometry and lower detail behind the barrier.

## Installation

Use Node.js 22.12+ or a newer compatible LTS release and npm.

```sh
git clone https://github.com/Bruce666-ppp/sign-madness.git
cd sign-madness
npm ci
```

## Local development

```sh
npm run dev
```

Open the local URL printed by Vite. The game needs no API keys, accounts or database.

## Building

```sh
npm run check
npm run build
npm run preview
```

The build includes type checking and emits a relative-path static site in `dist/`. Serve it over HTTP or HTTPS.

### Browser tests

Install desktop Chrome, then run `npm test` for 50 accelerated rounds. A test-only Vite transform exposes the instance in memory and lets Playwright advance the animation clock at phase boundaries. Tests exercise the renderer, hit testing, brush controls, blank submissions, mobile touch emulation, translation, resizing, reaction variety, state isolation, outbound request blocking and WebGL resource counts. Run `npm run smoke` after building for a real-time round using the untouched production bundle. Both commands serve local files through Playwright routing. Set the environment variable `CHANNEL` to `msedge` for Edge. Generated test screenshots stay in the ignored `test-results/` directory.

## Deployment

GitHub Pages uses **Settings → Pages → Source → GitHub Actions**. The [Pages workflow](.github/workflows/pages.yml) installs locked dependencies, checks types, builds and deploys only `dist/` on pushes to `main`. It can also be started manually in [Actions](https://github.com/Bruce666-ppp/sign-madness/actions/workflows/pages.yml).

## Privacy

Ink, the stage name and the session count live in memory. The game never reads back or classifies user drawings. Responses are selected independently by a shuffle bag. Each departing fan releases the canvases and textures. Refreshing clears the session. The three local storage keys are `lang`, `mute` and `tutorial`. The site loads its own static assets, with no analytics, upload service, cloud saves or third-party font requests. GitHub Pages handles ordinary web requests for those assets.

## Project structure

| Location | Responsibility |
| --- | --- |
| `src/main.ts`, `style.css` | Entry screen, localized controls, sound and layout |
| `src/data.ts` | Dictionaries, dialogue, weights, pens and shuffle bag |
| `src/game.ts` | Phase transitions, camera, pointer routing and reaction choreography |
| `src/actor.ts` | Appearance generator, face maps, articulated bodies and poses |
| `src/stage.ts`, `geo.ts` | Venue, crowd, shading, geometry and resource lifetime |
| `src/item.ts` | Signable meshes, base art, ink and compositing |
| `tests/` | Local Playwright browser checks |
| `public/`, `docs/` | Runtime assets, third-party notices, screenshots and art prompts |

To replace the procedural rig, adapt the `Actor` interface in `src/actor.ts`. Keep the root at ground level, expose body and head transforms, and map the two hand targets from torso-local space to your rig. The current animations use authored poses and interpolation. Hands and sleeves can intersect during extreme motions. The vase stays fixed while drawing.

## License

No redistribution license has been granted for the original project. Third-party components retain their respective licenses.

## Credits

- [Three.js](https://threejs.org/) and its contributors, [MIT license](public/three-license.txt).
- [Bangers](https://github.com/googlefonts/bangers) by the Bangers Project Authors, bundled via Fontsource under the [SIL Open Font License](public/bangers-license.txt).
- [Title art](docs/cover-prompt.md) and [landscape texture](docs/landscape-prompt.md) created for this game with OpenAI image generation. The title art follows the supplied concept reference.
- Character meshes, facial expressions, porcelain patterns, animation and synthesized audio are generated in code.
