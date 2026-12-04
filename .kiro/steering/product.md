# Product overview

## The work

A Kiroween 2026 entry, track Resurrection. An original adaptation of *Hua Bi* ("The Painted Wall") from Pu Songling's *Strange Tales from a Chinese Studio*, made to revive the multiplane camera technique of traditional animation.

Since 2026-11-22 the work is a complete short film shown together with the craft behind it:

- **The film**: 2 min 18 s. A song plays over it as narration. There is no lip sync and no dialogue.
- **The paper stage**: the same shot, with the plates standing at their depths in 3D and the camera moving among them. Below both is a track panel in the style of a compositing timeline. Viewers can see how each shot was built from layered plates and filmed by the camera.

The first plan put the film above the stage. In `studio.html` the two sit side by side: the camera view on the left, the stage on the right.

Deadline: 2026-12-04 14:00 Pacific Time (2026-12-05 06:00 Beijing time), with no extensions. Prefer a smaller scope done completely.

The contest rules were checked on 2026-11-07. The points that shape the work:

- The 2026 judging criteria are weighted equally: Potential Impact, Technological Implementation, Design, Innovation/Idea, Presentation.
- All submitted materials must be in English.
- The video is uploaded publicly to YouTube and uses no unlicensed music.
- The URL must stay available until 2027-01-30.
- Code carried over from older projects must be disclosed.
- AI art: the rules have no specific clause. We state plainly that the art is AI-generated.

## How the film is made

1. **Storyboard.** We fixed the shots: framing, camera direction and timing against the song.
2. **Animatic.** From our own character, scene and prop designs we made an AI-generated animatic to set the timing and the camera. In the code it is referred to as "v6".
3. **Rebuild on the multiplane stage.** Each shot is rebuilt from separate plates (backgrounds, characters, props, light and shade), placed at depth and filmed frame by frame by the workbench camera. The plates come from our approved designs, from new images made for the shot, and from frames of the animatic.
4. **Finishing.** Cut-out edges are cleaned, enlarged layers are upscaled and colour-corrected, and shots are graded so that cuts match. The full film is then rendered from the workbench shot by shot.

## Status (2026-12-04)

- The film has 50 shot numbers. Shot 8 is merged into shot 7, so the front end has 49 positions. All of them are rebuilt as layered shots and rendered live in the browser.
- The front end (`workbench/studio.html`) has the opening, the mural wall, the paper stage, the track panel, the lyrics and the credits. The interface is available in English and Chinese, with English as the default.
- The director's classroom from phase 1 stays available as a tab in `workbench/index.html`.
- The site is live at https://painted-wall.rullerzhou.com/. A fresh clone builds: the deployment builds from a fresh checkout on every push. Phones get a simplified layout.
- Submitted to Kiroween 2026 on 2026-12-04, with the English video, description and testing notes. Until the winners are announced (around 2027-02-03), the repository and the live site stay as submitted: nothing is pushed and the site is not redeployed. Further work goes into a fork.

## Project ledger

- Decisions and the status of every asset are kept in a ledger that the project lead maintains locally. It is not published with the repository. The public README only introduces the work.
- New decisions go into the ledger first and are acted on after that. If something conflicts with the ledger, the user's explicit instruction in the current turn wins, and the ledger is updated to match.
- Open questions are listed in the ledger. Do not carry out a candidate option as if it had been decided.

## People

- **The project lead** decides art approval, scope and everything else.
- **Kiro** coordinates, writes documentation and reviews work. Kiro built the phase 1 workbench (the director's classroom), the layered-film framework (`workbench/src/film/`) and a set of the shots.
- **Other AI coding assistants** also worked on shots, full-film versions and the front end, on assignments from the project lead.
- The art was generated with AI image and video tools. The project lead set the requirements and selected and confirmed the results.

## Scope decisions

- Meng Longtan does not appear, and no assets are made for him.
- There is no English cover of the song. The English interface shows an English translation next to the Chinese lyrics (decided 2026-12-02).
- The film keeps its original bright look in every shot. The darker "divine" treatment is used only on cover B (decided 2026-11-27).
- End cards, the title and black screens are added by script, not generated.

### Phase 1 decisions (2026-11-07, replaced by the film form on 2026-11-22)

Kept for the record; the work no longer follows them:

- The work was a "director's classroom" game: pick a preset camera, record a take, then join takes into your own animation.
- Development had three phases (to 11/14, 11/25 and 12/3).
- There were three scenes, the temple before, the painted world and the temple after, and only the scholar's walk was planned inside the painting.
- The camera view had an old-film look with seven sliders for the user. All of this is still in the director's classroom tab and was not removed.

## Language and licences

- The team works and keeps its documents in Chinese. The demo video, the project description and the testing notes get English versions before submission. This public `.kiro/steering/` is in English.
- Code: AGPL-3.0. Project art: CC BY-SA 4.0, see `assets/LICENSE.md`.
- The fonts shipped with the front end are open fonts (LXGW WenKai, Source Han Serif, Libre Baskerville, under the SIL Open Font License). They are subset and renamed, and kept with their licence texts in `workbench/src/studio/fonts/`.
- The art is AI-generated and we say so. It is never described as hand-painted. Generation records are kept by the authors and can be given to the contest organisers on request.
- External reference images are not project art, and their files are not in the repository.
- `.kiro/` must be committed at the repository root (a contest requirement) and must not be listed in `.gitignore`.
- The repository is public. Files in it contain no local absolute paths, accounts, keys or private configuration.
