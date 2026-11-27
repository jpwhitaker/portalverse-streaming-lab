# Contributing

Clone this repository normally; no recursive submodule step is needed. Use Node 22+ and the pinned pnpm version, then follow the root README to install, build, and run.

Create a branch such as `yourname/room-change`. Keep a room's artwork in its directory; changes to the player/SDK affect every room and should include compatible updates or a deliberate SDK version change. Keep asset credits intact. Existing room IDs identify the sample rooms, not deployment accounts.

Before a PR:

```sh
pnpm run build
pnpm run test
pnpm run check:portable
```

Update `CHANGELOG.md` with what changed and why. Include a browser/device walkthrough when changing rendering behavior; CPU tests do not verify GPU shaders. Never commit `.env` files, Vercel project links, cloud tokens, personal deployment URLs, or personal filesystem paths. Stage new files before running the portability scan so it includes them. The scan checks common patterns, not every possible secret.

Newcomers can fork and open a PR without cloud access. Maintainers should choose a shared GitHub organization, configure branch protection/checks, and add real team handles to `.github/CODEOWNERS` once ownership is agreed. No personal account is assigned as an automatic reviewer in this template.

Each Vercel project has its own Root Directory. Deployment access is separate from Git access. See [Deployment](DEPLOYMENT.md) before publishing a fork.

## Imported history

The three original component repositories each had one committed snapshot. The monorepo preserves these as three sequential component-import commits, followed by integration changes. Deployment addresses and personal filesystem paths were sanitized before import; therefore imported hashes differ from original hashes. No raw original-history branches are included. Original local repositories and deployment links were retained outside this repository during migration.

Author/asset attribution and upstream dependency/license references remain. This migration does not establish new redistribution rights for supplied assets; consult each room's credits.
