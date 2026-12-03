# Lessons

Two parts: lessons from this project (2026-11-28 to 12-03), and lessons from the project lead's earlier projects (collected 2026-11-07).

## From this project

- **Colour when splicing**: workbench screenshots are sRGB PNGs; encode them as BT.709 and tag the colour space. Two full-film versions were encoded as untagged BT.601, and once spliced into the BT.709 film the whole picture shifted colour. The render script was fixed on 2026-12-02.
- **The upscaler changes colour**: it brightens by 2–4 levels and adds about 5% saturation, so every upscaled layer needs a colour-correction pass (see "Finishing" in `art-pipeline.md`).
- **Leave the workbench alone while rendering**: editing files in `workbench/` or running the sync during a render makes the dev server hot-reload and reset the page to frame 0. It happened once: the last 5 frames of shot 1 were rendered as frame 0.
- **Compare frame by frame after re-rendering**: copied frames must decode identically to the previous version and the audio packets must match; replaced frames are compared with the new PNGs. Looking at a few screenshots misses wrong frames.
- **Check characters against the character sheet at full size**: on 2026-11-28 the same kind of mistake happened three times while layering one sequence: the eyes in a character clip turned into large cartoon eyes, Hanguang's top was changed to a long robe from a second-hand description, and a character layer had three feet. The project lead caught all three. Judging from thumbnails or from a description of the sheet misses these.
- **Concept art is not a final frame**: approved concept images are references and are not cut straight into shots.
- **Check what was already asked for before grading**: shot 45's brightening and moonlight were the project lead's request, and a colour-matching report nearly graded them back towards the animatic. Read the code comments first, then measure frame by frame.
- **Commit with each version**: a batch of changes stayed uncommitted while later versions were built on top of it, and afterwards it was hard to tell who changed what and whether it had been approved. Commit the code and assets of each full-film version when it is made (after asking the project lead).
- **"OK, commit" is not an approval**: asset status changes only on "final", "approved" or "usable".
- **Stop preview servers after use**: the front end keeps playing music in the background. When checking is done, stop the dev server and close the browser tab.

## From earlier projects

The project lead previously built two web character projects (a Three.js street scene with character animation, and a board of concept images). Below are practices that were proven there and are useful here. Items marked "not done before" have no precedent there and must be tried in this project.

### Demo video

- **Frame-by-frame screen recording**: start headless Chrome with Playwright and inject a fake clock that takes over `performance.now`, `Date`, `requestAnimationFrame` and timers. Advance 1/fps seconds per frame, take a screenshot, and join the frames with ffmpeg. Slow screenshots do not change the speed of the picture, and the page source needs no changes. Each shot is a JSON file with the viewport, frame rate, mouse moves and clicks, CSS added only while recording (to hide the interface), and network request overrides. The mouse is drawn in the page, with a small circle on click. The director's classroom's 12 fps clock is based on `performance.now`, so the fake clock can take it over directly; film shots have their own frame-by-frame export (`render-film-shot.mjs`) and need no fake clock.
- **Pitfalls**:
  - Clicking a moving target often misses; use a keyboard shortcut and draw the click circle instead.
  - After hiding the interface the canvas may not fill the frame, and edges show when the camera pushes in.
  - Cut music on the downbeat of a bar.
  - At 2× resolution one frame takes about 1.3 seconds, so one minute takes over half an hour to record.
  - Fix the random seed so every recording comes out the same.
- **Principle**: only demonstrate features that are finished.
- **Not done before**: a 3-minute English narrated video. Earlier projects only made silent clips of about 25 seconds.

### English version

- **Language order**: URL `?lang=en|zh`, then localStorage, then whether the browser's preferred language starts with zh. Write the result to `<html lang>`.
- **Keep text in one place**: one dictionary each for Chinese and English; missing English entries fall back to Chinese.
- **English runs longer than Chinese**: keep button labels to about 16 letters, allow wrapping or icon-only buttons on narrow screens, and use straight apostrophes `'`, because a subset font may lack curly ones.
- **English names**: check for unwanted meanings before choosing.

### Deployment

- **Cloudflare Pages Direct Upload**:
  - Use `npx wrangler@<pinned version>` with an explicit `--branch main` so it does not publish a preview.
  - When authorisation expires, the project lead signs in herself in the browser.
  - Upload only whitelisted files.
  - Ask the project lead before binding a domain, and add only the one record needed.
- **Caching**: on a custom domain, static assets were once cached for 4 hours and new pages loaded old styles. Put a content hash in file names or URLs. Vite's built file names already carry hashes, but `index.html` must not be cached long.
- **Acceptance checklist**:
  - Every URL returns 200 and the downloaded content matches the local hash.
  - No console errors and no unexpected CDN requests.
  - No horizontal overflow at phone width (390 px).
  - A screenshot of every interaction. Where evidence is incomplete, say what is missing.
- **GitHub Pages with GitHub Actions** (first done 2026-12-03):
  - On a free plan the repository must be public before Pages can be turned on.
  - Set the Pages source to GitHub Actions before the first push of the workflow; until then the Pages API returns 404.
  - Set a custom domain in the Pages settings. A workflow deployment ignores a `CNAME` file in the repository.
  - Keep the DNS record unproxied (DNS only), or GitHub cannot issue the certificate. Turn on Enforce HTTPS once it is issued.

### Checking the rules

The Kiroween rules were checked on 2026-11-07; the results are in the "Contest information" section of the local ledger.

- **How to record**:
  - Note the date checked and the official links, and use a table for dates, teams, tool requirements, judging and required materials.
  - Where wording is unclear, write "to confirm with the organisers" and prepare for both readings; do not decide on your own.
  - Only read: do not register, pay or upload.
- **Public statements**: stay inside honest limits. A borrowed style is not claimed as original, and prepared content is not described as generated live. The art in this project is AI-generated, and the description says so.
