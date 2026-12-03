# Roles and workflow

## Working together (since December)

The project lead may assign work directly to Kiro or to other AI coding assistants. They all work in the same folder, so:

- **Check the current state before taking over**, not just what was said in chat: `git status` and recent commits for uncommitted work, and the local record of the latest full-film version (which version is current, who made it, its status).
- **One writer per set of files at a time.** Say which files you will touch before starting. If someone else is editing a file or has uncommitted changes, ask the project lead first; do not overwrite them or commit them along with your own.
- **Every full-film version records who made it.** Some early versions did not, and finding out later meant going through session logs.
- **Commit the code and assets of each full-film version** when it is made, after asking the project lead. Once, a batch of changes stayed uncommitted while later versions were built on top of it. For a day the front end showed uncommitted files, and it was hard to tell who had changed what and whether it had been approved.
- **Reviewing someone else's work is read-only**: write your own review notes; do not change their check data, clips, code or assets.

## Art workflow

1. The project lead states a need or makes a decision.
2. Kiro splits it into single images or single tasks. Independent images can run in parallel, and each is accepted on its own.
3. Results and their records are stored locally. Frame extraction and cut-outs are done with local scripts.
4. Kiro reviews independently. If something fails, it is reworked in the same task with a note on what is wrong.
5. Kiro shows the result to the project lead and waits for her approval.
6. After approval, Kiro follows "After approval" in `art-pipeline.md` to update finals and documents.

## Review

Do not rely only on the other party's report; check for yourself:

- Recompute sizes, SHA-256 hashes and drift values. For a full film, recheck its hash and the frame-by-frame comparison.
- Open the new image or film and compare it side by side with the source, the reference or the previous version.
- Confirm the scope: only the agreed files were added, final files keep their hashes, and documents and pages were not changed.

## Reporting to the project lead

- Show the new image or comparison in the conversation, with the reference next to it, not just a file path.
- Say that it is a draft awaiting approval, what changed, the check values and any known flaws.
- Only when the project lead explicitly says "final", "approved" or "usable" does it become final. "OK, commit" agrees to a commit; it is not an approval.

## When something fails

- If generation fails, credits run out or the network misbehaves, report what happened and why, and wait for the project lead. Do not switch routes, and do not change network, proxy or system settings.
