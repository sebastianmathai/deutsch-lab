# DeutschLab

A browser-based German grammar course for A1–C1 revision, built from an offline curriculum review and original exercises. Start with any topic in Grammar Library or use the optional Learning Roadmap diagnostic. Set a name and a daily goal in Settings. No account, external analytics, API keys or runtime AI are required.

## Run locally

On this computer you can double-click **DeutschLab.html** in the project folder. This standalone edition includes the app, fonts and illustration. It needs no server or network. Generate it again after changing the app with `npm run build:local`. On a fresh checkout, install the dependencies first with `npm ci`. The generated file stays out of Git and the Pages artifact.

Use the same browser and file location for ongoing study. Browser support for file-based storage varies. Export a backup from Settings before switching browsers or moving between the file edition and a server.

## Run with Vite

Use Node.js 24 and npm. From the project directory run

```sh
npm ci
npm run dev
```

Open [the local app](http://localhost:5173/deutsch-lab/) or use the Vite URL if the port changes. Start with an empty browser profile to see the new-learner dashboard. Build with `npm run build` and serve with `npm run preview`. Open the URL ending in /deutsch-lab/. Both index.html files require a server and offer a link to the standalone edition when opened from disk.

## Study and protect progress

- Search German or English topic names with Ctrl+K. No prerequisites are locked.
- Complete a lesson to add a first review. In Übungen choose a mode, count and timer. Confirm that Saved appears before closing during an answer. One interrupted quiz can be resumed. Starting another replaces its queue and keeps historical answers.
- Use Revision to see missed items and review dates. Use Analytics to inspect score components. The diagnostic is informal. Suggested levels follow source placement or editorial judgment.
- In Settings use Export backup. Keep the JSON private. In another browser choose Restore backup, select the JSON and confirm replacement. Both reset and restore trigger a backup download first. Check that the browser permits downloads. CSV and notebook exports are for reading, not restoration.
- Storage is local to the browser profile and origin. Dev, preview and Pages usually have separate data. Clearing browser data removes progress. Avoid simultaneous quizzes in multiple tabs. A Pages host shares its origin with other projects under the same hostname.
- Offline access is optional in production under Settings. Enable it while connected. The service worker caches the application only. Close open app tabs when applying updates.

## Project guides

[Architecture](docs/architecture.md) · [PDF ingestion](docs/pdf-processing.md) · [Coverage](docs/content-coverage.md) · [Authoring](docs/content-authoring.md) · [Grammar](docs/grammar-engine.md) · [Analytics](docs/analytics.md) · [Design](docs/design.md) · [Skills](docs/skills.md) · [Testing](docs/testing.md) · [Pages](docs/github-pages-deployment.md)

Keep originals and all extraction outputs private. The public build needs only the repository and npm dependencies. No remote publication was performed during setup.
