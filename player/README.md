# Streaming lab player

This directory is the public player project in the shared monorepo. It owns the UI, renderer, camera, avatar, physics, and fixed portal loop:

**Streaming Lab → Avenue of Visages → Abyss Stepping Stones → Streaming Lab**, reversible at either portal.

## Architecture

The player contains no Visages/Abyss room implementation or models. It fetches their configured `room.json` manifests, checks room IDs, SDK/Three.js versions, portal coordinates and declared byte budgets, and imports each hashed module from its host. An import map provides one shared Three.js/WebGPU/TSL/SDK runtime. Rooms load their models from their own host.

This is **trusted remote code**, not a sandbox. Metadata checks and fixed-portal SDK guards do not restrict arbitrary JavaScript authority. Hashes are verified by the deployment check script, not for every download in the browser loader. A timeout cannot interrupt main-thread room code. See [sandbox research](../docs/SAFETY-AND-SANDBOXING.md).

## Local use

From this directory:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm start
```

The Node server runs on http://localhost:5180/ with `/ws` and `/api/health`. Run the two room projects on ports 5181 and 5182, or use the root runner to start all three. Build before starting; the start command serves compiled output. Two local tabs can test multiplayer. HTTPS is needed for WebGPU on a networked iPad.

## Hosting

Set Vercel Root Directory to `player`, build command `pnpm run build`, install command `pnpm install --frozen-lockfile`, and output `dist`. Set `VITE_VISAGE_MANIFEST` and `VITE_ABYSS_MANIFEST` to your public HTTPS manifests. Public hosts have no fallback to an author's deployment; missing settings leave the lobby available with configuration status.

Hosted players are solo unless `VITE_WS_URL` is provided; an explicit `?ws=` override is also supported. Local/private LAN players use their own same-origin Node server. Optional music has no external asset inventory by default. See [the full deployment guide](../docs/DEPLOYMENT.md) for account linking, configuration, and audio.

Production aliases can change while an existing session retains imported modules. Immutable public release retention, version pinning, and rollback across all three deployments are not implemented. Keep compatible releases available before using this approach for production multiplayer.

## Verification

`pnpm build` builds the shared runtime, typechecks, and produces the Vite application. `pnpm test` checks room admission, source configuration, loop integration, and the multiplayer server over real sockets.

With all local servers running:

```sh
node scripts/check-streams.mjs
node --experimental-vm-modules scripts/check-module-graph.mjs
```

Both scripts accept explicit deployment URLs; see the deployment guide. The module-graph check loads real ESM and models, ensures one Three.js core, and runs CPU mount/update/dispose. It does not render pixels or benchmark GPU performance.

Manual checks: walk the loop both ways on desktop and iPad; check host/version status; simulate an unavailable room host; check loading frame times and cleanup after repeated visits; confirm music is opt-in. The three-room loop retains both neighbors and is not an eviction stress test. The original demo received a successful user-reported iPad walkthrough, but the new portable configuration must still be checked on its own deployment.

## Source

Derived from Portalverse commit `bf184628bacdf6cde147be7d909771e3df7c4abd`. Room credits live in each room project's `src/CREDITS.md`. This lab is separate from the original game's repository and production hosting.
