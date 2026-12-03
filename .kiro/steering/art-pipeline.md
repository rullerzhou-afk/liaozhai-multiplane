# Art pipeline

Applies to new and revised characters, scenes, group scenes and layer assets. The art is AI-generated, and we say so.

## Asset status

- There are three states: draft, awaiting approval, approved. Only an explicit "final", "approved" or "usable" from the project lead makes an asset approved.
- "Right direction" or "much better" approves a direction, not a final.
- Say what was approved: a single character design, a design sheet and a scene are different things. Approving a whole image does not mean it has been layered, split into parts or animated.

## Before starting

1. Look up the current status and the official reference file for this character or scene.
2. Say which kind of round this is: a new design, a local edit of an approved image, or layering. The three have different inputs and checks.
3. List every input image and its role: edit target, identity, style, costume structure, colour or layout. Rejected drafts are not inputs unless the project lead says so.
4. Handle one kind of problem per round. When the project lead says "look first, don't change anything", only analyse.

## Generating and checking

- Generation channels, prompts and generation records are kept locally by the authors and are not published. API keys live only in environment variables or the local keychain.
- If the current channel is unavailable, stop and report what happened. The project lead decides; do not switch on your own.
- Local edits keep the original canvas: no extending, cropping or scaling.
- The raw output is copied into the project unchanged: no colour changes, no re-compression.

Every new draft gets these checks, written into its local record:

- **Size**: matches the source or the agreed canvas.
- **Hash**: the project file's SHA-256 matches the raw output.
- **Drift**: for local edits, the mean absolute channel difference (0–255) from the source outside the edited area. Explain values that are clearly high.
- **Visual**: side by side with the reference and the previous draft, check structure, proportions, ghosting, added objects and colour.
- Keep script-computed facts apart from visual judgements. Generative edits cause small changes, so never write "pixels kept exactly".

## After approval

1. Copy the approved draft byte for byte to its final file and check that the SHA-256 matches.
2. Update the matching section of the project ledger and its list of current finals.
3. If the gallery should include it, update the image path and version label in `character-gallery.html`.

## Layering

From 2026-11-29 the film was rebuilt shot by shot from the animatic's shot list. Plates are in `assets/layers/s<NN>-<description>/`; see `structure.md` for naming.

- Every layer keeps the canvas of its source scene (2560×1440) so that it lines up in the workbench.
- Each shot is classified by how its characters move before it is split: plates only; a few swapped drawings; moving plates; parts turning on a pivot; deformation; or a separate motion clip.
- Plates are cut from the approved designs, from new images made for the shot and from frames of the animatic, then written out with their position data.
- Character layers are mostly cut out frame by frame from AI-generated motion clips on a magenta background (see "Motion clips").
- Concept art is not a final frame. An approved concept image is a reference; it is not cut straight into a shot.
- Close-ups of the mural are drawn from the approved mural. Look at it before describing what should be there.

## Finishing

- **Edge clean-up**: magenta and green fringes from the cut-out are removed without cutting into the alpha. Judge the result on frames actually rendered by the workbench, at the size the film shows them, not on a single plate. After re-rendering, compare frame by frame with the previous full film; if only edges changed, the mean difference should stay within 2.
- **Upscaling**: video layers that the film shows enlarged are upscaled with an AI upscaler, giving `-sr-v1`, then pulled back to the original colours, giving `-sr-v2`, which the shot uses. The upscaler brightens by 2–4 levels and adds about 5% saturation, so the colour step is never skipped. Layers that are almost flat colour with no line work (dark grounds, soft light) are not upscaled.
- **Grading**: before grading towards the animatic, read the shot's code comments for changes the project lead has already asked for (for example the brightened shot 45, which she chose to keep). Measure frame by frame first: a shot whose average matches can still be off in individual frames. A whole-shot `grade` is used only for shots without shade or light layers; those layers are fitted in screen (sRGB) values.
- **Brightness**: the film keeps its original bright look; no "divine" darkening.
- **Checking characters**: when drawing, editing or reviewing a character, open the character sheet and zoom in: the face, each layer of the costume, the count of hands and feet. Hanguang's costume has three layers, and the waist layer is grey-green. Anything not checked at full size is reported as "not checked".
- Each processed set gets a local record of inputs, script, parameters and check values. It stays a draft until the project lead approves it.

## Motion clips (walking and other motion)

- **Start image**: the character in full side view on a pure magenta `#FF00FF` background, with no ground and no shadow.
- **Check the raw clip**: size, frame rate and frame count; whether the character's position and height stay stable from frame to frame; whether the background colour is even; whether the side view, identity and costume drift.
- **Cut a loop**: use silhouette differences to find one full cycle; the first and last frames should be close. The raw clip has held frames, so first merge runs of identical frames into one pose, then place one frame per pose at 12 fps. Taking every other frame mechanically picks up repeated poses and stutters. Check that the silhouette difference between neighbouring frames is even, including the jump back to the start.
- **Cut-out**: remove the magenta background. Check for leftover magenta and for parts of the body removed by mistake, and look at the edges over dark, light and patterned backgrounds.
- **Delivery to the project lead**: a preview page (switchable background, frame rate, frame stepping) with the check values and known problems.
- Prompts and submission records for video generation are kept locally by the authors.
