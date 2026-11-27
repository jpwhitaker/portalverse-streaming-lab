# Visage — independent room host

Room ID: `jp-visages-synthesis`. Source artwork and logic live in `src/`; original credits are in `src/CREDITS.md`.

This is one of three standalone repositories in the Portalverse streaming lab. The player repository owns the UI, renderer, multiplayer connection and main portals. This repository publishes only the room module and its assets.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm start
```

Serves `dist/` at http://localhost:5181/ with public CORS. `dist/room.json` inventories all outputs with byte counts and SHA-256 hashes; the entry and models use hashed filenames. A build fails above 12 MiB per package or 4 MiB per file, if the entry loses its default export, or if it bundles a duplicate Three.js runtime.

Public manifest: https://visage.example/room.json

Deploy: `vercel deploy --prod --yes`. Vercel builds this repo independently with `vercel.json`. A compatible room update needs no player rebuild; reload the player to discover it.

The `sdk/` directory is a typechecking snapshot of the shared contract and helpers. Runtime imports listed in `shared-imports.json` stay external and are provided by the player's import map. The room's local `defineRoom` binds to `manifest.json`, not the player's catalog. Three.js is pinned to 0.187.0 and SDK compatibility is `portalverse-stream-v1`.

Production builds exclude the original developer tuning panels. This is trusted executable room code, not a sandbox or progressive spatial asset streaming. Read the player's README for version-retention limitations, CPU-vs-GPU testing boundaries, and the manual iPad acceptance pass.
