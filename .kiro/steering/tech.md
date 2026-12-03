# Technical conventions

## Decided

- A web app: judges open a link and use it.
- The 3D view uses Three.js through React Three Fiber, with drei for helpers. The interface is React; state is zustand.
- The stage lies sideways: the camera films from the front and the layers stand one behind another.
- Scene units are centimetres. Coordinates: x right, y up, z towards the camera, the wall at z = 0. The camera always looks along −z, square to the plates, and only pans and dollies.
- The film runs at 24 frames per second (`FILM_FPS = 24`). Characters and props that swap drawings do so at their own rate, mostly 12 drawings per second ("on twos"). The director's classroom still plays at 12 frames per second.
- Character motion uses several techniques: swapping whole drawings, moving plates, parts turning on a pivot (a door hinge, a hand raising a lamp), and transparent frame sequences cut out from AI-generated motion clips. The puppet rig files planned in phase 1 were not made; pivots and angles are written directly in each shot's code.

## Entry pages

`workbench/` is Vite + React + TypeScript (strict), with pnpm. The build has two pages (`input` in `vite.config.ts`):

- `index.html`: the workbench, with two tabs: "film breakdown" (`src/film/`) and the director's classroom (`src/scene/`, `src/shots/`, phase 1). `?render=<shot id>` opens the page used for frame-by-frame export; `?still=` freezes a classroom frame for screenshots.
- `studio.html`: the public front end (`src/studio/`).

## Film breakdown (since 2026-11-29, `workbench/src/film/`)

- Shot code is in `src/film/shots/`: 48 shots in 46 shot files (shots 24 and 25 share `s24-s25-curtain.ts`; shot 38 is in `s39-relight.ts`), collected in `shots/index.ts`. `kit.ts` and `petals.ts` hold shared code.
- Layer positions, sizes and file names are in `src/film/data/` (48 JSON files), written by the layer-extraction scripts. Shot 10 reuses shot 7's layers and shots 24–25 are full-frame sequences, so they read no JSON of their own.
- A shot (`FilmShot`, see `types.ts`) records its number, its name, its start and end in the animatic, its frame count, the camera position for every frame, its layers from far to near, and a whole-frame grade (a 3×4 colour matrix, `grade`).
- Layer kinds: `plate`, `sequence` (drawings swapped per frame), `cloud`, `color`, `shade`, `light`, `shape`.
- Plates are placed in 2560×1440 canvas coordinates; `geometry.ts` converts them to centimetres (`canvasToWorld`, `cameraForView`, `placeBox`, `keyframes`).
- The film breakdown tab shows the camera view on top and, below it, the plates and the camera in 3D for the same frame.

## Front end (`workbench/src/studio/`)

- Components: `Opening`, `Wall` (the mural wall, one clip per shot), `Stage` (the paper stage), `Tracks` (the track panel), `CinemaBar`, `LyricOverlay`, `Credits`, `Tour`.
- Shot list `slots.ts`: 50 shot numbers in 49 positions (shot 8 is merged into shot 7). Every position has a layered shot and is rendered live. A muted copy of the animatic is shown only where no layered shot exists, which no longer happens; the page does not preload it and loads it only if needed.
- Mural wall clips: `clipRevisions` in `store.ts` says which `assets/studio/clips-v<N>/` folder each shot plays. After a new full-film version, export clips for the changed shots and update this table.
- Languages: English and Chinese, English by default; the choice is kept in `localStorage` under `studio-lang`. Text lives in `i18n.ts`, `copy.ts` and `lyrics.ts`.
- Fonts: open fonts, subset to the characters used, in `src/studio/fonts/`. After changing lyrics or interface text, the subsets must be rebuilt, or new characters will be missing.

## Asset sync

- Each asset is stored once, in `assets/`. `workbench/scripts/sync-assets.mjs` copies the listed files to `workbench/public/assets/` (not committed) before `dev` and `build`. New assets must be added to its list.
- The WebP plates under `assets/layers/` are synced automatically.

## Rendering the film

- **Frame-by-frame export**: start `pnpm dev`, then run `node scripts/render-film-shot.mjs <page URL> <shot id> <output folder> [width height]`. The default is 1280×720; the full film uses 1920×1080. The script starts only a local headless Chrome (debugging port 9334) with no proxy-related flags.
- **Colour**: screenshots are sRGB PNGs. Encoding converts them to BT.709 and tags the colour space. The full film is H.264, yuv420p, BT.709, TV range, 1920×1080, 24 fps.
- **Splicing**: replace only the shots that changed, copy all other frames from the previous version unchanged, and copy the audio as is. Then check frame by frame: copied frames must decode identically to the previous version, and replaced frames are compared with the new PNGs.
- **While rendering**, do not edit files in `workbench/` or run the sync: the dev server's hot reload resets the page to frame 0 and the exported frames come out wrong.
- After rendering, stop the dev server and close the browser tab: the front end keeps playing music in the background.

## Checks

- `pnpm typecheck`, `pnpm build`.
- Screenshots: `node scripts/shoot.mjs <URL> <output folder>` for the director's classroom; the frame-by-frame export for film shots.
- In dev mode the director's classroom checks that no framing goes past the farthest plate, and reports any overrun in the console.

## Deployment

- **Live since 2026-12-03 at https://painted-wall.rullerzhou.com/** (GitHub Pages with a custom subdomain). Task 9 of the phase 1 spec (Cloudflare Pages) was dropped in favour of this.
- `.github/workflows/pages.yml` in the public repository builds `workbench/` with GitHub Actions on every push to `main` and publishes `workbench/dist/`. It serves `studio.html` as `index.html` and renames the tools page to `tools.html`; the files in the repository keep their names. GitHub Pages was chosen because the contest asks for public source on GitHub and this keeps the site and the repository together. The URL must stay available until 2027-01-30, so the subdomain's DNS record has to stay too.
- The custom domain is set in the repository's Pages settings, not with a `CNAME` file (a workflow deployment ignores that file). Its DNS record is a CNAME to the GitHub Pages host, not proxied, so that GitHub can issue the HTTPS certificate.
- The build output is `workbench/dist/` with `base: './'`, so relative paths work under any sub-path.
- GitHub refuses files over 100 MB. The full rendered film is larger than that, so it cannot go into the repository as is. The site carries only what the pages load (per-shot clips and plates); the full rendered film is not part of it.
- Deployment involves accounts and credentials. Explain the plan first and wait for the project lead's approval.

## Production scripts

- Production scripts (layer extraction, upscaling and colour correction, clip export, font subsetting) are maintained locally by the authors and are not published.
- Conventions: Python 3 with Pillow, plus numpy for the layer and finishing scripts; only the standard library for network requests; ffmpeg for frame extraction and encoding.
- Scripts contain no local absolute paths, endpoints or keys; these come from arguments or environment variables.
