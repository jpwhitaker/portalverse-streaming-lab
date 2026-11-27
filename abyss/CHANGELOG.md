# Changelog

## Portable monorepo — 2026-11-27

- Changed this component to live in one shared lab repository while retaining its own build, lockfile, and Vercel Root Directory.
- Removed personal deployment endpoints and local account bindings from the distributable checkout and imported history.
- Design & engineering decisions: coworkers should deploy to projects they own, with explicit public room URLs and no dependency on another contributor’s hosting. See the root deployment guide.

## Independent room streaming experiment — 2026-11-27

- Added a standalone repository extracted from Portalverse for the three-repo hosting proof.
- Design: the player owns UI, renderer, route gates and multiplayer; room packages load across HTTPS origins and reuse the host runtime. Trusted code only; this is not a sandbox or a data-only room format.

- Prepared the room for independent hosting with public CORS and content inventory; kept original room artwork intact.
- Build rejects duplicate Three.js, unsupported dependencies and oversized packages, so the host provides one shared rendering runtime.
