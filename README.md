# The Painted Wall · a multiplane camera workbench

A web workbench that revives the **multiplane camera technique from traditional cel animation production**, built for Kiroween 2026 (track: Resurrection).

The story is an original adaptation of *Hua Bi* ("The Painted Wall") from Pu Songling's *Strange Tales from a Chinese Studio*: a scholar stares at a temple mural until he drifts into it, and when he comes back out, the mural has changed.

The multiplane camera is a shooting setup, not a drawing medium. Flat artwork is placed at different depths in front of a camera, and moving the camera produces parallax and depth. Cels (the transparent sheets that carried the drawings) are only background here. This project does not claim to reproduce the whole cel production process. The planned puppet-style characters (jointed parts, with faces and hair swapped as whole images) borrow from a different traditional technique. In phase 1 the walking character is still a sequence of 14 pre-drawn frames, and the jointed rig is not implemented yet.

## What you can do

The workbench is a small "director's classroom":

1. Pick a scene, then pick one of the preset camera positions. Cameras cannot be dragged.
2. Record a take with that camera.
3. Arrange the takes on a timeline: reorder, delete, play the whole film.
4. Watch the plan view (a top-down diagram) to see how the camera moves relative to the layers.
5. Adjust seven film-look effects (grade, grain, flicker, gate weave, vignette, scratches and dust, softness) on the camera view.

Everything plays at 12 frames per second, frame by frame, so you see a series of still pictures rather than interpolated motion.

## Status

Work in progress for the Kiroween 2026 deadline. Phase 1 (one temple scene, three cameras, record, arrange, play) is implemented in `workbench/`. Scenes and camera framings are still prototypes, not final shots.

Known limitations right now:

- The interface is Chinese only. An English interface is planned.
- The prototype's temple background plate is a trial asset that is not included in this repository yet, so a fresh clone does not build until the layered background is published.
- Only the temple scene has its own artwork. The other two scenes are labelled "placeholder" in the app: "Inside the painting" shows a single finished still, and "Temple, after" reuses the temple plate, so the mural there still shows the earlier hairstyle.
- Layered (separated) scene artwork and the in-world scenes are not done yet. The finished stills are in `assets/` and can be browsed in `character-gallery.html`.

## Tech

- Vite, React 19 and TypeScript (strict), state in zustand, package manager pnpm.
- Three.js through React Three Fiber, with drei helpers.
- Coordinates: x right, y up, z towards the camera, the wall at z = 0, units in centimetres. The camera always looks along -z and only pans and dollies, like a real multiplane stand.
- Each scene lists its layers (far to near) and its cameras. Each camera is a pure function from frame number to camera and character state. The camera view and the plan view both read from it, so they cannot disagree.
- In development mode the app checks every scene, camera and frame, and reports any framing that would show empty space beyond the farthest layer.

To run it:

```
cd workbench
pnpm install
pnpm dev
```

## Art

All characters, scenes and cover images were generated with AI image and video tools, then directed, selected and confirmed by the project team. They are not hand-painted, and many of the images still carry the C2PA Content Credentials that mark their AI origin. The look takes its cue from traditional Chinese animated films. The generation records are kept by the authors and can be provided to the contest organizers on request.

Open `character-gallery.html` in a browser to see the cover options, the character sheets and the scene stills.

## Repository layout

| Path | Contents |
| --- | --- |
| `workbench/` | The web app |
| `assets/` | Final artwork and the walking frames the workbench uses |
| `character-gallery.html` | Cover and character gallery (Chinese captions) |
| `.kiro/` | Kiro steering files and the phase 1 spec |

## Built with Kiro

The project was developed in Kiro. The conventions for product, tech, structure and art workflow live in `.kiro/steering/`, and the phase 1 workbench was built from the spec in `.kiro/specs/director-classroom-phase1/` (requirements, design and tasks). Both are written in Chinese.

The first commit of this project is dated 2026-11-05, inside the Kiroween 2026 submission period.

## License

- Source code: [AGPL-3.0](LICENSE).
- Art in `assets/`: [CC BY-SA 4.0](assets/LICENSE.md), with an AI-generation disclosure.
- Everything else (documentation, the gallery page, the Kiro files): AGPL-3.0, like the source code.

Built with Kiro. This is an independent project, not affiliated with or endorsed by Kiro or Amazon.
