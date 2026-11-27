# Deploying and sharing the lab

## One clone, three deployments

This is a monorepo, with ordinary directories rather than Git submodules. Publish it to a shared GitHub organization or another team-owned remote and invite collaborators. Coworkers can clone it normally; forks work too. There is no dependency on the original author's cloud account.

Git access and Vercel access are separate. Contributors can build and test locally without cloud credentials. A shared production deployment needs agreed Vercel project owners and deployment permissions. Someone deploying a personal fork should create projects in their own Vercel account/team.

## Vercel dashboard setup

1. Sign into **your own** Vercel account and select the intended team. Import **your copy** of this Git repository.
2. Create a project for `visage`, setting its **Root Directory** to `visage`. Use Framework Preset **Other**, build command `pnpm run build`, install command `pnpm install --frozen-lockfile`, and Output Directory `dist`.
3. Create a second project for `abyss`, using Root Directory `abyss` and the same commands/output.
4. Deploy both. Copy their public production URLs and append `/room.json`. Each manifest and its JavaScript/GLB assets must load without a Vercel login. The component `vercel.json` files set public CORS for room assets.
5. Create a third project for `player`, using Root Directory `player` and the same commands/output. Add these **public build-time** settings:

   | Setting | Value |
   | --- | --- |
   | `VITE_VISAGE_MANIFEST` | Your Visages project's full HTTPS `/room.json` URL |
   | `VITE_ABYSS_MANIFEST` | Your Abyss project's full HTTPS `/room.json` URL |
   | `VITE_WS_URL` | Optional: your dedicated multiplayer server's secure WebSocket URL; leave blank for solo |

6. Choose the intended production Git branch for each project and deploy the player. Environment changes require a player rebuild. Set environment values separately for Preview and Production as appropriate.
7. Open the player and walk the entire loop. The “Streaming lab · room hosts” panel should show your room hosts. Test the HTTPS deployment on iPad as well as desktop.

Keep builds within each component's Root Directory; they do not need source files outside it. The repository root is not a fourth application and should not be selected as a deployment root. These are independent dependency projects with separate lockfiles, so do not assume workspace-based automatic skipping of unaffected builds. Configure ignored-build rules later if needed.

Vercel supports multiple projects from one Git repository with separate Root Directories. [Official monorepo guide](https://vercel.com/docs/monorepos)

Connecting your repository to Vercel enables its Git deployment workflow, subject to that account/team's permissions and plan. GitHub membership alone does not grant permission to deploy another team's project. [Official Git deployment guide](https://vercel.com/docs/git)

## No inherited account binding

The repository includes no `.vercel/project.json`, account scope, project ID, token, or personal production endpoint. Each person's project selection happens in their own Vercel dashboard or local CLI session. Build and test commands never deploy anything, and CI performs no deployment.

Prefer the dashboard instructions for first setup. If you use the CLI later, verify the signed-in account with `vercel whoami`, then deliberately link the monorepo to your projects using `vercel link --repo`. Inspect the selected projects before deploying. Local `.vercel/` files are ignored and must not be shared or committed. Once someone links a checkout, future CLI deploys follow that local choice; Git cannot prevent an authorized user from choosing the wrong project.

Keep tokens in your deployment platform's secret store or local ignored configuration. Never put them in `VITE_` values: Vite includes those in client JavaScript. Manifest URL fields reject embedded credentials, query strings, and fragments. They are public asset locations, not signed/private download URLs.

## Local overrides and multiplayer

For local overrides only, copy `player/.env.example` to `player/.env.local` and fill in public values. Do not commit the resulting file. Without overrides, loopback/private LAN hosts discover room servers on 5181/5182 automatically. Public hosts have no default room endpoint.

The local Node player server supports multiplayer on the same origin. Publicly hosted players default to solo, including on custom domains. For hosted multiplayer, run the player server on a suitable persistent Node host and explicitly set `VITE_WS_URL` to its secure WebSocket endpoint. This setup does not connect to another deployment's server automatically.

## Optional audio

The adaptive soundtrack code remains, muted initially, but its checked-in asset inventory is empty. This avoids dependency on anyone else's asset host. To add audio, put files you are authorized to distribute in `player/public/audio/` and populate `player/packages/core/src/audio/musicAssets.json` with same-origin paths:

```json
{
  "abyss-bed": {
    "webm": "/audio/abyss-bed.webm",
    "m4a": "/audio/abyss-bed.m4a"
  }
}
```

See `musicMix.ts` for remaining track IDs. No cloud credentials belong in the inventory. Existing synthesized portal audio does not require hosted files.

## Verify your deployment

In the `player` directory, supply the actual URLs of your deployments:

```sh
node scripts/check-streams.mjs <visage-manifest-url> <abyss-manifest-url>
node --experimental-vm-modules scripts/check-module-graph.mjs <player-url> <visage-manifest-url> <abyss-manifest-url>
```

Angle-bracket arguments are placeholders, not literal shell commands to copy unchanged. The first script checks bytes, hashes, CORS, and MIME types. The second checks the real module graph and CPU lifecycle; it does not render pixels or compile GPU shaders. Follow with a browser/iPad walkthrough.

The player can load compatible room updates without being rebuilt if manifest URLs stay the same; existing sessions retain already imported code. Production aliases may move between releases. Public immutable asset retention and session version pinning remain unfinished—see the player README and sandbox research. A single Git commit records source compatibility, not the exact versions currently served by three moving production URLs.
