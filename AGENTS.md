# AGENTS.md — pagliacci.app

The landing page of Mister Pagliacci (public). The app's private repository mounts this one as a submodule at
`landing/`, and most changes are made from there (its `AGENTS.md`, localization skill and `scripts/verify.sh`
cover this page). Commit and push here first, then commit the new submodule pointer in the app repository.

- `index.html` is a `{{key}}` template filled from `src/i18n/<code>.json`; add new strings to `en.json` and
  translate them through the app repository's localization skill.
- No third-party scripts, fonts or requests: the CSP in the generated `_headers` has `connect-src 'none'`.
- Before pushing: `vp run check`, which is `vp check && vp build && vp test run && vp exec laching-landing check &&
  node scripts/site-check.mjs`. `deploy.yml` runs the same five and deploys `main` to Cloudflare. The tests in
  `tests/` read `dist/`, so they run after the build.
- `scripts/site-check.mjs` (copy verbatim from `agent-setup`, never edit here) reads `dist/` and fails on a
  range-syntax media query, text that can render under 16px (14px inside a drawing) and the template look (eyebrow
  labels, a bar on one side of a card, decorative capitals or tracking, Inter first, blinking dots, an italic word
  in a heading). An exception goes in `site-check.json`, next to `package.json`, with a `why`.

## Vite+

`vp <name>` runs a built-in. `vp run <name>` runs the project script or task.
Use the full check above after changes. See `node_modules/vite-plus/docs` or `vp env doctor` for setup issues.
