# Changelog

## Independent room streaming experiment — 2026-11-27

- Added a standalone repository extracted from Portalverse for the three-repo hosting proof.
- Design: the player owns UI, renderer, route gates and multiplayer; room packages load across HTTPS origins and reuse the host runtime. Trusted code only; this is not a sandbox or a data-only room format.

- Published the room at `https://visage.example/room.json` with public CORS and content inventory; kept original room artwork intact.
- Build rejects duplicate Three.js, unsupported dependencies and oversized packages, so the host provides one shared rendering runtime.
