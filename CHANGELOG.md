# Changelog

## Shared research context — 2026-11-27

- Added `docs/BRAINSTORM.md` and linked it from the README alongside the sandboxing research.
- Design & engineering decisions: give new collaborators the original infrastructure goals, the difference between package delivery and isolation, the current prototype's evidence, and the open questions before they start implementation. Kept proposed features distinct from working behavior.

## Portable team monorepo — 2026-11-27

- Changed the three local repositories into one monorepo with ordinary `player/`, `visage/`, and `abyss/` directories; preserved sanitized component snapshots as separate import commits.
- Added root install/build/test/local-server commands, collaboration/deployment guides, public environment examples, a tracked-file/history portability scan, and CI validation without cloud deployment credentials.
- Removed personal hosted-room defaults, filesystem paths, local Vercel bindings, and inherited hosted soundtrack URLs. Empty audio inventory avoids requests to another contributor's hosting; credits and room IDs remain intact.
- Changed public player deployments to require explicit room manifest URLs and default to solo unless configured with a multiplayer endpoint. Missing room settings produce an actionable status instead of contacting an author's deployment.
- Added regression coverage for local discovery, explicitly configured hosts, invalid URLs, and missing hosted configuration.
- Design & engineering decisions: make one clone and PR workflow usable by current teammates and newcomers while retaining three independent deployments. Sanitization happens before history import so deleted configuration cannot reappear through Git history. Original local histories and deployment settings are backed up outside this repository. No cloud deployment or account connection is performed by builds or CI.
- Validation: all three production builds and 112 tests passed. A fresh ordinary clone installed and built all components and passed the reachable-history portability scan; generated production output was also checked for personal deployment endpoints. No new browser walkthrough or cloud deployment was performed.

## Safety research and team sharing — 2026-11-27

- Added `docs/SAFETY-AND-SANDBOXING.md` with the current trust boundary, proposed worker/interpreter architecture, resource and network controls, migration costs, remaining failure modes, and a deliberate-failure test plan.
- Added the initial sharing guide (superseded by `docs/DEPLOYMENT.md`) describing a parent repository with three Git submodules, source publication, coworker workflows, and separate Vercel project connections; documented the monorepo alternative.
- Changed the root README to link both documents and clarify that the outer directory is not yet a Git repository.
- Design & engineering decisions: preserve independent room ownership and the existing working streaming demo while making the distinction between remote hosting, sandboxing, resource containment, and reproducible source distribution explicit. This is documentation only; repository remotes, runtime behavior, and deployments are unchanged.
