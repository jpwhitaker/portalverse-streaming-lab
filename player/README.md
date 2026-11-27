# Portalverse streaming lab

Three independent Git repositories live side by side: `player`, `visage`, and `abyss`.
The original `the original Portalverse checkout` checkout is unchanged.

Public HTTPS player: https://player.example/

Loop: **Streaming Lab → Avenue of Visages → Abyss Stepping Stones → Streaming Lab**, reversible at either portal.

## What this proves

The player contains no Visages/Abyss room source or models. It fetches each creator's `room.json`, checks the room ID, SDK/Three.js versions, portal coordinates and declared byte budgets, then imports the hashed ES module from that creator's host. The room loads its GLBs from the same host. Browser import maps resolve all shared Three.js/TSL/SDK imports to the player's runtime: one engine, camera, UI, identity and portal loop.

This preserves the real room shaders, assets and behavior. It is **trusted remote code**, not a data-only format or sandbox. A JavaScript interface cannot prevent arbitrary fetches, synchronous stalls or excessive GPU work. The manifest inventories our build outputs; it does not police every possible runtime network request. Hashes are verified by the deployment check script; the browser loader currently validates their format/inventory, not every downloaded byte.

The fixed route-gate override is rejected by the loader's context wrapper, and routing uses the host catalog. This prevents accidental SDK-level gate movement; trusted code still has access to the page and scene.

## Run locally

Use Node 22+ and the pinned `pnpm@12.23.0` (Corepack can provide it). In three terminals:

```sh
cd visage
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

```sh
cd abyss
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

```sh
cd player
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open http://localhost:5180/. Room hosts listen on 5181 and 5182; the player's Node server owns `/ws` and `/api/health` on 5180. Open two local tabs to test co-op. This does not use the original game's server or Railway instance.

HTTP LAN URLs can fall back to WebGL. Use the public HTTPS player on iPad to enable WebGPU. There is no local certificate setup in this experiment.

## Hosted setup

- Player: https://player.example/
- Visages manifest: https://visage.example/room.json
- Abyss manifest: https://abyss.example/room.json

Each repo is a separate Vercel project with its own build and deployment. Room assets allow public cross-origin reads and performance timing; hashed files get immutable caching, while the discovery manifest is revalidated. Under HTTPS the player defaults to these two hosts. Local HTTP defaults to ports 5181/5182 on the player's hostname.

Override sources at player build time with `VITE_VISAGE_MANIFEST` and `VITE_ABYSS_MANIFEST`. Do not accept arbitrary room code URLs from user-entered query parameters.

The Vercel player intentionally runs **solo** unless `VITE_WS_URL` is configured (a `?ws=wss://…` override is also supported). It does not connect to Eric's production multiplayer server. The existing in-memory Node room manager is the dedicated multiplayer option. Deploy it on a persistent Node host for hosted co-op; distributing the same process across independent function instances would require shared state/pub-sub and reconnection handling, which are outside this delivery test.

To publish changed artwork, build/test and run `vercel deploy --prod --yes` inside that room repo; then refresh the player. The player itself does not need rebuilding for a compatible room update. Existing browser sessions keep their already imported module.

**Version retention limitation:** the production aliases point to the latest deployments. Vercel's immutable deployment URLs currently require account authentication, so they are not suitable public module URLs without a project-specific access change. This MVP logs content versions but does not pin an entire multiplayer session to immutable public releases, retain all previous files at the production alias, or provide cross-version rollback. Do not deploy updates during a comparison session; solve release retention/version pinning before production use.

## Validation

In each repo: `pnpm build && pnpm test`.

In `player`:

```sh
node scripts/check-streams.mjs
node --experimental-vm-modules scripts/check-module-graph.mjs
```

Against Vercel:

```sh
node scripts/check-streams.mjs https://visage.example/room.json https://abyss.example/room.json
node --experimental-vm-modules scripts/check-module-graph.mjs https://player.example/ https://visage.example/room.json https://abyss.example/room.json
```

The first check downloads every declared file and checks sizes, SHA-256 hashes, public CORS, and JS MIME types. The second loads the actual deployed ESM graph through the player's import map, asserts one Three.js core, loads the real models, and runs CPU mount/update/dispose against a shared Scene. It **does not compile shaders or render pixels**. Its timing is not a GPU/browser benchmark.

Unit tests cover incompatible packages, undeclared/escaping paths, byte limits, portal locking, context getter preservation, concurrent request sharing, and retry after HTTP 503. The copied server suite checks multiplayer over real sockets. Room suites cover the original room logic. `tests/streamLoop.test.ts` checks both portal directions.

## Manual acceptance pass

1. Open the HTTPS player on desktop and iPad; enter the lobby and walk the entire loop in both directions. UI and player identity should persist without a page navigation.
2. Expand **Streaming lab · room hosts** to see origin, version, package bytes and loading phase. Compare first entry and a return visit.
3. Locally, stop one room server before opening a fresh player tab. The lobby should remain playable; the failed host should be reported. Restart it and retry travel after the preview loader's five-second backoff.
4. Use browser network throttling to check whether background loading interrupts the current room. Record frame-time percentiles and shader-compile stalls, not just average FPS.
5. Verify the music remains opt-in and the UI's mobile controls work.

Not yet verified: a real browser/WebGPU walkthrough, iPad frame pacing, GPU memory, resource cleanup under real rendering, or hosted co-op. The three-room loop keeps both neighboring rooms resident, so it is not an eviction stress test. Progressive spatial streaming, GPU performance enforcement, untrusted-code isolation, and full release pinning remain future work.

## Source

Forked from Portalverse commit `bf184628bacdf6cde147be7d909771e3df7c4abd` for JP's experiment. Room asset credits remain in each room repo's `src/CREDITS.md`. No changes were made to the original Portalverse checkout or deployment.
