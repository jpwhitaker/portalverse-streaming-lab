# Room safety and sandboxing research

Date: 2026-11-27. Status: design proposal, not implemented or security-certified.

## Purpose

Let creators host independent rooms while the public player owns navigation, identity, UI, and the portal loop. A room may fail; the player and neighboring rooms should remain usable. Room scripts must not make requests using the player's authority or interfere with another room.

The practical target is containment of room-script failures and bounded resource use. We cannot promise that a browser tab will survive every GPU fault, engine bug, or system-wide memory shortage.

This document combines independent Codex and Neon research with a review of the current lab. Claude's requested review did not run because authentication expired. The recommendations below are engineering proposals; the platform facts are linked to primary documentation.

## What exists today

The lab has one monorepo with three independently deployable projects: `player/`, `visage/`, and `abyss/`. The browser downloads remote JavaScript and models and renders them locally. Hosting on different servers or accounts does not itself isolate execution.

Relevant code:

- [Package loader](../player/app/roomPackage.ts): checks manifest identity, SDK compatibility, fixed portal positions, and declared download budgets, then dynamically imports remote JavaScript into the player's page.
- [Room lifecycle](../player/packages/core/src/engine/RoomInstance.ts): runs room callbacks directly; `update()` has no per-room exception barrier. Some activation and cleanup callbacks already have exception handling, which cannot interrupt a stuck callback.
- [Current architecture and validation](../player/README.md): explains the shared rendering runtime and hosting setup.

The current 12 MiB package and 4 MiB file limits concern declared download sizes. They are not RAM, VRAM, draw-call, or shader-time limits. A small file can generate expensive geometry or allocate large buffers.

Manifest hashes currently describe the inventory and are checked by a deployment verification script. The browser loader does not verify every downloaded file's bytes. Its timeout cannot cancel JavaScript already executing. The SDK wrapper that rejects portal movement prevents accidental API misuse, not malicious code with scene access.

JP reported a successful iPad Pro M5 walkthrough. This establishes a useful delivery demo, not sandbox validation or a measured performance result.

## What we can and cannot contain

These are intended properties of the proposed implementation, subject to testing—not guarantees already provided by the lab.

| Failure or unwanted access | Proposed control | Remaining limitation |
| --- | --- | --- |
| Room throws an exception | Catch it at the sandbox boundary; quarantine the room | Host-side command handling must also validate and handle errors |
| Room loops forever | Separate worker; interpreter deadline; host watchdog terminates worker | Does not reserve CPU capacity or promise precise real-time deadlines |
| Room touches UI, credentials, or another room | No browser objects exposed; room-scoped handles checked by host | Bugs in the bridge or sandbox remain security bugs |
| Room makes arbitrary network requests | No network API in the interpreter; host asset broker; restrictive CSP | Every exposed host operation must be reviewed for indirect network access |
| Room floods messages | Bound output inside trusted wrapper before sending; one response per request | Rejecting messages after arrival cannot undo queueing/copy costs |
| Room allocates excessive script memory | Interpreter limit, bounded WASM heap, bounded bridge buffers | Does not cap all browser memory or GPU allocations |
| Room exceeds geometry/texture/draw budgets | Host admission checks and allocation ledger | Download size alone cannot predict render cost |
| Room refuses cleanup | Terminate worker; host releases tracked resources | Shared assets need reference counting; device memory reclamation is not instantaneous |
| Shader hangs or device is lost | Reviewed material implementations; budgets; recovery path | Shared GPU faults can affect every room |
| Browser or OS kills the tab for memory pressure | Conservative total budget and eviction | No application-level guarantee can prevent every tab termination |

The WebGPU specification explicitly describes shared GPU resources and denial-of-service concerns. Separate devices, workers, or frames should not be advertised as independent GPU failure domains. [WebGPU security considerations](https://www.w3.org/TR/webgpu/#security-denial-of-service)

## Recommended architecture

Keep one player-owned renderer to preserve the shared camera, depth, live portal composition, and room transitions. Move untrusted room behavior into one disposable worker per mounted sandboxed room. Inside each worker, evaluate the room script in QuickJS/WASM; execute only the trusted wrapper as native worker JavaScript.

```text
Creator's HTTPS host
  room manifest + versioned assets + behavior script
                    |
                    v
Player asset broker: approve origin, bound bytes, verify release and hashes
                    |
          +---------+----------+
          |                    |
          v                    v
Host-owned assets       Disposable room worker
and renderer            + QuickJS interpreter
          ^                    |
          |                    v
          +------ bounded commands, validated by player

Player always owns UI, portals, avatar, physics, and room resource ledgers.
```

Workers have their own event loop and can be terminated. They are not an OS-process or per-worker memory-quota guarantee. Native workers also expose APIs that an untrusted room should not receive. [HTML worker standard](https://html.spec.whatwg.org/multipage/workers.html)

QuickJS exposes interpreter memory and stack limits and an interrupt hook. Browser APIs are supplied explicitly by its embedding host. Use one runtime per room, pin the exact build, and test the configured limits. Bound the surrounding WASM memory and bridge allocations separately. [QuickJS documentation](https://github.com/justjake/quickjs-emscripten)

Keep the outer worker watchdog even with interpreter interruption. A reported slow built-in operation illustrates why interruption frequency must be tested rather than assumed for every operation. [QuickJS interruption issue](https://github.com/justjake/quickjs-emscripten/issues/219)

### The room contract

Room code describes assets, object layouts, allowed material parameters, animation, and events. It never receives a Three.js object, renderer, GPU device, DOM object, fetch function, native callback into the player, or another room's handle.

The host binds each message channel to a room instance and generation. Object IDs are scoped to that instance. A script cannot claim another room ID to gain authority. Commands such as create, move, change material parameters, and remove refer only to those scoped IDs.

Use a host-driven protocol with one outstanding tick request and one bounded reply. The trusted wrapper caps command count, nesting, strings, buffers, and encoded size before copying anything to the host. The interpreter has no raw `postMessage`, Worker constructor, or transferable-object capability. The host validates again, rejects non-finite values and unknown operations, and discards stale replies after disposal/retry.

Do not block the render loop waiting for room behavior. Render the last valid state when a reply is late. Apply a bounded amount of accepted work each frame; a small command that creates many meshes or triggers shader compilation still needs a cost budget. Critical collision and player movement remain host-owned.

### Network and asset admission

Default room permission is no network. The host downloads approved assets with omitted credentials and a conservative referrer policy, validates actual bytes and hashes, and passes asset IDs or bounded data inward. Never expose a general-purpose URL-fetch proxy.

Reject unapproved redirects and external references inside models. Cap response bytes while reading, before building large strings or parsing. Bound decoded geometry, image dimensions, texture mip chains, instances, and total live allocations as well as compressed/download bytes. Use a narrow supported asset-format subset and maintained decoders.

An attacker who controls both a manifest and its files can supply matching hashes. Hashes establish correspondence with an approved release; they do not establish that its behavior is safe. Pin releases in a host-controlled catalog and retain their files. The existing moving production aliases do not yet provide that release-retention guarantee.

CSP is an additional layer, not the sandbox itself. `connect-src 'none'` addresses connection APIs, but policies also need to constrain script/module loading, workers, frames, and other resource types. The trusted runner's WASM initialization and worker response policy need deliberate testing. Do not copy an incomplete CSP string into production and assume all request paths are closed. [CSP specification](https://www.w3.org/TR/CSP3/)

### GPU access and creative freedom

“This room owns these pixels and objects” is enforceable at the API level. “This room can never consume GPU time needed by another room” is not a browser guarantee.

For the first sandboxed contract, implement reviewed player-side materials for stone skin, eyes, cobbles, liquid ripples, smoke, and glow. Authors choose models, layouts, textures, colors, and bounded animation parameters. New shader algorithms require review; arbitrary WGSL, TSL closures, and custom GPU layers are not accepted from untrusted rooms.

Even approved materials need limits on instances, vertices, screen coverage, transparency, texture sizes, variants, and upload/compile work. Treat GPU time limits as adaptive performance policy, not an interruptible hard quota. A later declarative material graph could broaden authorship if its complexity and resource use are bounded.

### Active rooms, previews, and failure recovery

Run gameplay behavior only in the active room where possible. Neighboring portals can use frozen snapshots or host-controlled animations. This reduces background work; it is not an additional security boundary. Loading, asset parsing, and initial scene construction still need isolation and budgets before entry.

On room failure: stop requests, invalidate its generation, terminate the worker, and release its resource ledger without invoking untrusted cleanup. A neighboring portal becomes unavailable with an explicit retry. If the player is inside the failed room, provide a host-owned safe floor/fallback scene and a return-to-lobby action. Preserve menu input and player identity. Avoid automatic crash/reload loops.

Handle GPU device loss as a wider incident: preserve recoverable application state and attempt renderer reconstruction. The most recently active room is a suspect, not proof of fault. A destroyed tab requires a reload; no in-tab recovery code can run afterward.

## Alternatives and tradeoffs

**SES/Endo** supplies capability restriction through hardened JavaScript and compartments. It does not itself give a separate event loop or memory budget, so it would still need an execution and resource strategy. [SES documentation](https://raw.githubusercontent.com/endojs/endo/master/packages/ses/README.md)

**Comlink** simplifies worker RPC. It does not supply our resource policy or a safe command surface. Start with explicit messages so permitted operations and limits remain easy to inspect. [Comlink documentation](https://github.com/GoogleChromeLabs/comlink)

**A separate-origin sandbox iframe** can add an authority boundary around a trusted runner. It adds hosting, communication, CSP, and browser-compatibility work; it is not proof of independent CPU, memory, or GPU failure containment. Avoid assuming a sibling subdomain is cookie-less: parent-domain cookies and server policy matter. Opaque-origin worker behavior requires actual Safari testing. [HTML sandbox rules](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#attr-iframe-sandbox)

**One renderer per room** would require a new portal compositing and synchronization design and potentially more device/resource overhead. It does not automatically solve shared GPU failure. Preserve the current host renderer for this MVP.

**Trusted first-party rooms** may remain an explicit temporary compatibility lane, but a trusted room can still take down the shared player. A mixed session cannot claim the containment properties of an entirely sandboxed session.

## Migration of Visages and Abyss

This is a room-contract change, not simply wrapping the current imports in a worker.

- Visages: move its reviewed skin/eyes/ground/liquid rendering into host implementations. Send ripple impact positions and times as bounded events. Keep LOD, instancing, and dev UI host-side.
- Abyss: move reviewed stone/smoke/glow materials into the host. Represent moving platforms and collision as data or approved motion functions evaluated by the host, so visuals and player support stay synchronized.
- Both: replace arbitrary callbacks with declared operations; keep generation-heavy pure math off the render thread; make every host-created resource attributable and disposable.

Preserve the current artwork as a visual baseline. First prove a small sandboxed room works before spending time translating the two large rooms.

## Proposed proof: Chaos Room

Add a dev-only room between healthy rooms in the lab. It should exercise the real proposed boundary, not merely throw inside today's trusted main-thread imports.

| Injection | Required observation |
| --- | --- |
| Throw during startup or update | Only that room quarantines; UI and movement remain usable |
| Infinite loop, including a slow built-in operation | Host watchdog terminates worker; no render-loop dependency on reply |
| Huge output and rapid output attempts | Trusted wrapper rejects before sending; no unbounded main-thread queue |
| Script allocation beyond configured limit | Only the room fails; measure total browser memory separately |
| Request another room's object or a stale object | Rejected; other room state remains unchanged |
| Fetch, socket, module import, or indirect asset URL attempt | No unauthorized request reaches controlled test endpoints |
| Oversized response, bad hash, unexpected redirect, malformed model | Rejected within admission budgets; healthy rooms remain usable |
| Missing or broken cleanup | Host ledger returns to baseline after eviction; repeat across many visits |
| Simulated device loss | Host shows recovery UI and attempts reconstruction; do not equate simulation with surviving a real driver hang |

Run on desktop and JP's iPad Pro M5 using HTTPS. Record maximum frame gaps, input responsiveness, failure detection time, request logs, live resource counts, and repeated enter/exit results. A provisional foreground watchdog target of 500 ms and fallback within about one second is a test target, not a real-time browser guarantee. Account for background-tab throttling.

Use controlled allocation tests rather than deliberately exhausting the whole device. Do not deliberately run GPU-hanging shaders in a normal user's session. Add more than the resident room window to exercise actual eviction; today's three-room loop does not stress that path.

## Decisions still needed

1. Exact interpreter/WASM build and measurable memory behavior on Safari.
2. Versioned command schema, resource ceilings, and per-frame host-work budgets.
3. Which material templates belong in the first supported SDK.
4. Whether a separate-origin runner adds enough value for the first experiment.
5. Public immutable release storage, rollback, and multiplayer version pinning.
6. Performance and containment acceptance thresholds from actual device measurements.

Proceed first with the tiny Chaos Room and its host boundary. Only after those checks pass should the team migrate Visages and Abyss or describe community rooms as sandboxed.
