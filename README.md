# Portalverse streaming lab

One repository, three independently deployable projects. The player loads Visages and Abyss from room hosts you configure. Each project can deploy to a separate Vercel project in your own account or to a compatible static/Node host.

```text
player/   Public player, shared renderer, UI, portals, optional multiplayer
visage/   Avenue of Visages room module and assets
abyss/    Abyss room module and assets
docs/     Deployment, collaboration, and sandbox research
```

## Run locally

Use Node 22+ and `pnpm@12.23.0` (Corepack can provide the pinned version).

```sh
pnpm run setup
pnpm run build
pnpm run dev
```

Open **http://localhost:5180/**. The room servers run on 5181 and 5182. The player discovers those local hosts automatically; no cloud account or environment file is required. Run `pnpm run test` to test all three components. Rebuild after source changes; this runner serves built output.

Use HTTPS for WebGPU on an iPad. HTTP on your LAN can fall back to WebGL.

## Deploy your own copy

Follow [Deploying and sharing](docs/DEPLOYMENT.md). Import your Git repository into three Vercel projects with Root Directories `visage`, `abyss`, and `player`. Deploy the rooms first, then set the player's two public manifest URLs and deploy the player.

No account IDs, Vercel project links, tokens, or personal deployment URLs are included. A hosted player with no room URLs configured keeps the lobby and reports the missing settings; it does not contact someone else's room host. `VITE_` settings are public browser configuration, never secret storage.

The room IDs and artist credits remain for attribution and SDK compatibility. Public upstream library/source and asset-license links are not deployment destinations. The soundtrack inventory is empty so this copy does not fetch music from someone else's asset hosting; see the deployment guide for optional self-hosted audio.

## Team workflow

Everyone uses one normal clone and one PR workflow—no submodules. See [Contributing](docs/CONTRIBUTING.md). Each component keeps its own lockfile and build; the root scripts coordinate them without a shared dependency workspace.

- [Infrastructure brainstorm](docs/BRAINSTORM.md)
- [Safety and sandboxing research](docs/SAFETY-AND-SANDBOXING.md)
- [Player architecture and verification](player/README.md)
- [Deployment and sharing](docs/DEPLOYMENT.md)
- [Changelog](CHANGELOG.md)

**This is still trusted remote JavaScript, not a sandbox.** The research document describes future protections. No secrets should be given to room code. Hosting independence does not imply execution isolation.
