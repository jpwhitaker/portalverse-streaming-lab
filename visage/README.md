# Visage — independent room host

Room ID: `jp-visages-synthesis`. Artwork and logic live in `src/`; original credits are in [src/CREDITS.md](src/CREDITS.md).

This is one independently deployable project in the shared lab monorepo. The player owns UI, renderer, multiplayer, and main portals. This project publishes only its room module and assets.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm start
```

Serves `dist/` at http://localhost:5181/ with public CORS. `dist/room.json` inventories outputs with byte counts and SHA-256 hashes. The entry and models use hashed filenames. Builds enforce 12 MiB per package, 4 MiB per file, a default room export, and no bundled duplicate Three.js runtime.

For your own Vercel project, select Root Directory `visage`, build command `pnpm run build`, install command `pnpm install --frozen-lockfile`, and Output Directory `dist`. No account/project binding is included. See [Deployment](../docs/DEPLOYMENT.md) before linking a project. A compatible room update needs no player rebuild when the manifest URL stays the same; reload the player to discover it.

`sdk/` is a typechecking snapshot of the shared contract/helpers. Imports listed in `shared-imports.json` stay external and use the player's import map. The local `defineRoom` binds to `manifest.json`. Three.js is pinned to 0.187.0; SDK compatibility is `portalverse-stream-v1`.

Production builds exclude the original dev tuning panels. This is trusted executable code, not a sandbox. See [the player README](../player/README.md) for version-retention and verification limitations.
