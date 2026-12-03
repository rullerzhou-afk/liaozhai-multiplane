# Folders and naming

## Folders

| Path | Contents |
| --- | --- |
| `README.md` | Project introduction (English) |
| `character-gallery.html` | Covers and character gallery; open it directly in a browser |
| `assets/characters/` | Final character sheets and single character designs |
| `assets/scenes/` | Final scenes, group scenes, covers and shot paintings, plus the temple background the director's classroom loads |
| `assets/motion/` | Motion frames (cut-outs) used by the director's classroom |
| `assets/layers/` | Plates for the film shots: usually one folder per shot, `s<NN>-<description>/`; the workbench loads the WebP files |
| `assets/studio/` | Per-shot clips for the mural wall (`clips-v<N>/`), the two songs, the cover and opening clouds, and the AI animatic `film-v6.mp4` |
| `assets/LICENSE.md` | Art licence and AI-generation disclosure |
| `workbench/` | The web app: `src/film/` film breakdown, `src/studio/` front end, `src/scene/` and `src/shots/` director's classroom, `scripts/` sync, screenshots and frame-by-frame export |
| `.kiro/` | Steering and specs |

Records, prompts, production scripts, check images, versions the pages no longer load and the full-film renders are kept locally by the authors and are not published with the repository. Files the pages load are published even when they are still drafts awaiting approval.

## Asset naming

- File names use lowercase English and hyphens.
- Final files: `<subject>-final.png` for sheets and scenes, `<subject>-character-design-confirmed.png` for single character designs.
- An approved draft is copied byte for byte to its final name. Images are never regenerated just to rename them.
- Old versions are kept, never overwritten. New content gets a new version number. This repository holds only the versions the pages load; the rest stay in the authors' local archive.

## Layer naming

Examples: `assets/layers/s22-cloud-windows/`, `assets/layers/s13-guard-lamp/`.

- Plates and frame sequences have descriptive names: `cloud.webp`, `fig-w1-morning/` (one folder per frame sequence).
- Finishing passes never overwrite the original; they add a version suffix:
  - Edge clean-up: `-v2/`, `-v3/`, `-v4/` for shots 13, 20 and 22 (for example `fig-w1-morning-v4/`), and `-edge-v1/`, `-edge-v2/` for the later batch (for example `s02-temple-walk/man-video-edge-v1/`).
  - Upscaling: `-sr-v1` is the upscaler's raw output and `-sr-v2` is the colour-corrected result that shots use. Suffixes can stack, for example `scholar-v3-sr-v2/`.
- The version named in a shot's code is that shot's current version. Older versions stay in the authors' local archive for frame-by-frame comparison and rollback.

## Clip naming

- Clips: `assets/studio/clips-v<N>/shot-<NN>.mp4` with a `.webp` poster of the same name. The version number follows the full-film version. A new version holds only the shots that changed; unchanged shots keep playing from older folders.

## Motion naming

- Cut-out frames are in `cutout-v<N>/frames/`, numbered in playback order from `walk-00.png`.
