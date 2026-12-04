# The Painted Wall · a multiplane camera workbench

[![The opening page of the live site: the title 画壁 · The Painted Wall over the painted cover, with the Enter the painting button](docs/screenshots/opening.jpg)](https://painted-wall.rullerzhou.com/)

A short animated film and the camera stand it was shot on, built for Kiroween 2026 (track: Resurrection). The project revives the **multiplane camera technique of traditional animation**: flat paintings set at different depths in front of a camera, so that moving the camera produces parallax and depth.

The story is an original adaptation of *Hua Bi* ("The Painted Wall") from Pu Songling's *Strange Tales from a Chinese Studio*: a scholar stares at a temple mural until he drifts into it, and when he comes back out, the mural has changed.

The multiplane camera is a shooting setup, not a drawing medium. This project does not claim to reproduce the whole cel production process. It rebuilds the camera stand in the browser and shoots a 2 min 18 s film on it.

**Live site: https://painted-wall.rullerzhou.com/** (best on a computer; phones get a simplified layout).

**Demo video (2 min 57 s): https://www.youtube.com/watch?v=AyWHD2tEPV8**

<a href="https://www.youtube.com/watch?v=AyWHD2tEPV8"><img src="https://img.youtube.com/vi/AyWHD2tEPV8/maxresdefault.jpg" width="640" alt="Demo video on YouTube: the cover with the title 画壁 · The Painted Wall and the line Multiplane camera, rebuilt in the browser"></a>

## What you can see

Open the [live site](https://painted-wall.rullerzhou.com/), or start the app as described under [Tech](#tech) and open `studio.html`:

![The camera stand with shot 6 open: on the left, the camera view of the scholar carrying his lamp past a red pillar; on the right, the same frame as separate plates at their depths in front of the camera; below, the lyric slips and one track per plate](docs/screenshots/camera-stand.jpg)

1. **The mural wall.** Every shot of the film hangs on a long wall, grouped by chapter. Rest on a picture to see it move; choose one to open it on the camera stand.
2. **The camera stand.** The left half shows what the camera films. The right half shows the same frame from outside: each painting is a separate plate at its own depth, with the camera in front. Turn the stand to see the stack from the side.
3. **One row per plate.** The track panel lists the plates from nearest to farthest. Hide a plate to see what was behind it, in the camera view and on the stand.
4. **Take it apart.** Open `studio.html?reveal` and choose a shot to see a short animation that pulls the plates of a shot apart in depth and puts them back.
5. **Watch only.** Play the whole film with its song, with the lyrics shown on title slips in Chinese, and in English as well when the interface is in English.

The interface is in English by default and can be switched to Chinese. A few plate names in the track panel are still shown in Chinese only.

`index.html` ([tools.html](https://painted-wall.rullerzhou.com/tools.html) on the live site) holds the working tools: the **film breakdown** (every shot with its camera view and its 3D layout, frame by frame) and the **director's classroom** from phase 1 (pick a preset camera, record takes, join them into your own animation, with an optional old-film look).

## How the film was made

1. **Storyboard.** We fixed the shots: framing, camera direction and timing against the song.
2. **Animatic.** From our own character, scene and prop designs we made an AI-generated animatic to set the timing and the camera.
3. **Rebuild on the multiplane stand.** Each shot was rebuilt from separate plates (backgrounds, characters, props, light and shade), placed at depth and filmed frame by frame by the workbench camera. The plates come from our approved designs, from new images made for the shot, and from frames of the animatic. Characters move by swapping drawings, by moving plates, by parts turning on a pivot, or as frame sequences cut out from AI-generated motion clips, mostly at 12 drawings per second on a 24 fps film.
4. **Finishing.** Cut-out edges were cleaned, enlarged layers were upscaled and colour-corrected, and shots were graded so that the cuts match.

## Status

Submitted to Kiroween 2026 (track: Resurrection) on 2026-12-04. All 49 shot positions of the film are rebuilt as layered shots and render live in the browser. The repository and the live site stay as submitted while the contest is judged.

Known limitations:

- On phones the camera stand is simplified: the side panel is hidden, and with the phone held sideways only the play bar and a one-line note are left below the two views. The full stand and track panel are meant for a computer. The phone layout has been checked in a browser at phone sizes, not yet on real devices.
- The working tools in `index.html` (film breakdown and director's classroom) and the gallery page have Chinese text only.
- The full rendered film is not in this repository: it is larger than GitHub's 100 MB file limit. The front end plays per-shot clips and renders every shot live instead.

## Tech

- Vite, React 19 and TypeScript (strict), state in zustand, package manager pnpm.
- Three.js through React Three Fiber, with drei helpers.
- Coordinates: x right, y up, z towards the camera, the wall at z = 0, units in centimetres. The camera always looks along -z and only pans and dollies, like a real multiplane stand.
- Each film shot is a small module: its layers from far to near, the camera position for every frame, and an optional colour grade. The camera view and the 3D stand both read from it, so they cannot disagree.
- `workbench/scripts/render-film-shot.mjs` exports any shot frame by frame from the running app, encoded as BT.709.

To run it:

```
cd workbench
pnpm install
pnpm dev
```

Then open `http://localhost:5173/studio.html` for the film and the camera stand, or `http://localhost:5173/` for the working tools. `pnpm dev` and `pnpm build` first copy the assets the pages load from `assets/` into `workbench/public/assets/`.

The live site is built and published by `.github/workflows/pages.yml` (GitHub Actions and GitHub Pages) on every push to `main`. It serves `studio.html` as the home page and the working tools as `tools.html`.

## Art

All characters, scenes, cover images and motion were generated with AI image and video tools, then directed, selected and confirmed by the project team. They are not hand-painted, and many of the images still carry the C2PA Content Credentials that mark their AI origin. The music was also made with AI tools. The look takes its cue from traditional Chinese animated films. The generation records are kept by the authors and can be provided to the contest organizers on request.

Open `character-gallery.html` in a browser to see the cover options, the character sheets and the scene stills.

## Repository layout

| Path | Contents |
| --- | --- |
| `workbench/` | The web app: `studio.html` (film and camera stand) and `index.html` (film breakdown and director's classroom) |
| `assets/layers/` | The plates each film shot loads, one folder per shot |
| `assets/studio/` | Per-shot clips for the mural wall, the songs, the opening artwork, and the AI animatic `film-v6.mp4` (the camera view falls back to it for any position without a layered shot; all positions are layered now) |
| `assets/characters/`, `assets/scenes/`, `assets/motion/` | Final character and scene artwork, plus the temple background and walking frames the director's classroom uses |
| `character-gallery.html` | Cover and character gallery (Chinese captions) |
| `.kiro/` | Kiro steering files and the phase 1 spec |

## Built with Kiro

The project was developed in Kiro. The conventions for product, tech, structure and art workflow live in `.kiro/steering/` (in English), and the phase 1 workbench was built from the spec in `.kiro/specs/director-classroom-phase1/` (requirements, design and tasks, in Chinese). Kiro also built the layered-film framework and a set of the shots. Other AI coding assistants worked on further shots and the front end, on assignments from the project lead.

The first commit of this project is dated 2026-11-05, inside the Kiroween 2026 submission period.

## License

- Source code: [AGPL-3.0](LICENSE).
- Art in `assets/`: [CC BY-SA 4.0](assets/LICENSE.md), with an AI-generation disclosure.
- Music: the two songs (`assets/studio/theme-song.m4a`, `assets/studio/film-song.mp3`) and the song audio in the per-shot clips (`assets/studio/clips-v*/`) are not covered by the licences above; all rights are reserved by the author. The pictures in the clips are under CC BY-SA 4.0 like the rest of the art.
- Screenshots in `docs/screenshots/`: CC BY-SA 4.0 like the art they show. The song lyrics visible in the track panel belong to the song and stay all rights reserved.
- Fonts in `workbench/src/studio/fonts/`: SIL Open Font License; the licence texts are in the same folder.
- Everything else (documentation, the gallery page, the Kiro files): AGPL-3.0, like the source code.

Built with Kiro. This is an independent project, not affiliated with or endorsed by Kiro or Amazon.
