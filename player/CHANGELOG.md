# Changelog

## Independent room streaming experiment — 2026-11-27

- Added a standalone repository extracted from Portalverse for the three-repo hosting proof.
- Design: the player owns UI, renderer, route gates and multiplayer; room packages load across HTTPS origins and reuse the host runtime. Trusted code only; this is not a sandbox or a data-only room format.

- Added a local lobby and the reversible lobby → Visages → Abyss loop, remote manifest admission, timeout/error reporting, and main-portal locking.
- Added a browser import map and separately built runtime so independent room modules share one Three.js/TSL instance.
- Added package integrity and CPU lifecycle checks, plus loader recovery and real-socket multiplayer tests.
- Published the HTTPS player at `https://player.example/`; Vercel runs solo by default while the local Node host supports co-op.
- Documented that downloaded code remains trusted, frame-rate budgets are not yet enforced, and public immutable releases/version pinning remain unfinished.
