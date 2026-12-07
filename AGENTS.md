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
- `scripts/site-check.mjs` (a byte-for-byte copy of agent-setup's: never edit it here) reads `dist/` and fails on a
  range-syntax media query, text that can render under 16px (14px inside a drawing) and the template look (eyebrow
  labels, a bar on one side of a card, decorative capitals or tracking, Inter first, blinking dots, an italic word
  in a heading). An exception goes in `site-check.json`, next to `package.json`, with a `why`.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
