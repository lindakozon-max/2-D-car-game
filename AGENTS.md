# Vehicle Lab coding instructions

This is a beginner-friendly 2D vehicle-building game starter.

- Use JavaScript, Vite, Phaser, and the existing Matter physics system.
- Change only the code needed for the requested feature. Do not rewrite unrelated files.
- Keep code small, readable, and easy for a beginner to adjust.
- Keep adjustable game values in `src/config.js` and part properties in the existing parts module.
- Use the existing vehicle-design format. Store design data, not live physics objects.
- Preserve the working buggy, driving controls, reset behavior, and camera.
- Implement only the requested feature. Leave unrelated scaffolding unchanged.
- Do not add a dependency unless the feature needs it; explain why first.
- Do not introduce paid services, API credentials, or accounts for local features.
- Never commit secrets, local environment files, or generated build output.
- Run `npm run build` after code changes. Play-test changes to controls and physics when browser access is available.
- Before every coding task, inspect `git status`, fetch from GitHub, and safely integrate the latest branch before editing. If the worktree is clean, use a fast-forward-only pull. If local changes exist, preserve them: inspect and record them, then use a safe stash-and-restore or another non-destructive integration method. Never discard changes with reset or checkout commands; stop and explain conflicts that cannot be resolved safely.
- After every coding task, run `npm test` and `npm run build`. Fix failures caused by the change before committing.
- After verification, commit the requested changes and push to GitHub. Never force-push. Confirm the push succeeded by checking the push result and that the local branch is up to date with its remote; explain any blockers.
- Explain what changed and how the student can test it in a few simple sentences.
- Never access the D drive.
