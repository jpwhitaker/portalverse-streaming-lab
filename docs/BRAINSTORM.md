# Independently hosted rooms: infrastructure brainstorm

Date: 2026-11-27. This captures the discussion behind the streaming lab, the working prototype, and proposals still to test. It is not a claim that the proposed safety architecture is implemented.

## The problem we want to solve

A collaborative world gets harder to maintain when every contributor's room shares one application bundle, execution thread, and renderer. A large or expensive room can slow the experience before the player enters it. A room can accidentally break the agreed path or portal placement. Download size does not tell us how much rendering work a room will create.

The aim is a stable public player with a required room contract. Contributors should be able to build and host rooms independently while people travel through a continuous portal loop. Room ownership should not mean ownership of the player UI, identity, neighboring rooms, or deployment credentials.

## Proposed division of responsibilities

**The player owns:** the common UI, camera/avatar, identity, navigation, main portals, multiplayer connection, loading status, and recovery experience. In the proposed sandbox design, it also owns physics and all renderer/GPU resources.

**A room provides:** its manifest, models and textures, layout, visual style, motion, and interactions. The host decides which contract versions and capabilities it accepts. Authors should have clear diagnostics when a package is incompatible or exceeds a budget.

**A room host provides:** public, versioned package files over HTTPS. It can be a creator's own Vercel project, another static host, or a Node server. Being in the same hosting account is not part of the runtime contract.

**A multiplayer server provides:** authoritative shared state and presence. Static asset delivery and multiplayer simulation are separate concerns; independently hosted artwork does not require independently authoritative player movement.

## What “streaming” means in this lab

The browser fetches a room manifest, downloads its JavaScript and models from that room's host, and renders the result locally. The room servers are not rendering video frames. The main server does not need to proxy every asset download.

This prototype loads room packages on demand. It does not yet progressively stream pieces of a room based on visibility or implement a general geometry/texture streaming system.

The working arrangement is one shared player and two sample rooms:

```text
Player deployment              Visages deployment       Abyss deployment
UI + shared rendering runtime  room.json + JS + GLBs     room.json + JS + GLB
             \                       |                       /
              +---------- player's browser ----------------+
                          renders the portal loop
```

The browser import map supplies a shared Three.js/TSL/SDK runtime. Each room package supplies its own code and assets. Manifests declare compatibility, file inventory, and fixed portal coordinates. See [the player README](../player/README.md) for the actual implementation and its limits.

## What the demo establishes

- The player can load the existing Visages and Abyss artwork from separate HTTPS origins and present a reversible portal loop.
- Compatible room updates can be published separately from the player when their manifest URLs remain stable.
- The original hosted prototype received a successful user-reported iPad walkthrough.
- The current repository can be cloned, built, and configured for another person's deployments without inheriting the original author's hosting endpoints.

This is evidence for delivery and composition. It is not proof of isolation, low GPU cost, reliable eviction, or production multiplayer release consistency.

## Room contract ideas

Keep the main entrance and exit positions under player control. Require a traversable route, declared collision data, and a predictable lifecycle. A room should be disposable when it falls outside the resident window.

Budget several different things separately: downloaded bytes, decoded memory, geometry and instances, texture allocation, draw work, shader variants, loading work per frame, and total resident-room cost. A roughly one-megabyte model can still be expensive when repeated at scale with complex materials.

Use loading progress and actionable failures. An unavailable room should not leave the player stuck in a broken portal. Preview quality and update frequency can adapt to available resources. Frozen previews and active-room-only behavior may reduce background work, but do not themselves sandbox code.

## Safety priority

It is acceptable for a room to fail. The main goal is that its failure does not take down the player or another room. Room scripts should also lack access to player credentials, arbitrary network requests, and unrelated objects.

“A room can only change its own objects” and “a room cannot exhaust shared resources” are different requirements. Ownership checks address the first; execution isolation and resource budgets address parts of the second.

The recommended experiment is a host-owned renderer with disposable room workers and a restricted command protocol, potentially using QuickJS/WASM inside each worker. Arbitrary GPU code remains a shared failure risk. The detailed rationale, alternatives, and sources are in [Safety and sandboxing](SAFETY-AND-SANDBOXING.md).

## Source organization and deployment

The first prototype used three local repositories. For a growing team, the chosen structure is now one monorepo with three independently deployed projects. It gives newcomers one clone, one documentation set, and one PR workflow for changes spanning the room interface and player.

That choice does not require every future room to live here. External authors can keep their own repositories and hosting as long as their packages satisfy the supported contract. Repository ownership and runtime hosting are separate choices.

Each person configures their own deployment account and room manifest URLs. The repository supplies no deployment credentials or inherited project links. See [Deployment](DEPLOYMENT.md) and [Contributing](CONTRIBUTING.md).

## Suggested next experiments

1. Build a tiny Chaos Room behind the proposed sandbox boundary. Test exceptions, infinite loops, excessive messages, allocations, and unauthorized network attempts while healthy rooms stay usable.
2. Measure desktop and iPad frame pacing, memory, loading spikes, and repeated eviction. Include more rooms than the resident window so cleanup actually occurs.
3. Define the smallest useful command/material contract, then migrate a limited piece of Visages or Abyss without losing its appearance or interaction.
4. Add public immutable releases, retained assets, rollback, and session version pinning so room updates cannot create mixed-version multiplayer sessions.
5. Test a room hosted by a different contributor/account and document the authoring and publishing workflow from a fresh clone.

## Open decisions

- How much shader freedom can we support while bounding GPU risk?
- Which behavior and collision operations belong in the first public SDK?
- Which budgets should be hard admission limits, and which should adapt to device performance?
- When should a portal show a snapshot versus a live preview?
- How should a failed active room return the player safely to the lobby?
- How will authors publish releases and how will sessions select compatible versions?
- Which state belongs in the shared multiplayer server versus room-specific services?

The next milestone is a measured containment proof, followed by a usable authoring contract—not a promise that arbitrary room code can never crash a browser tab.
