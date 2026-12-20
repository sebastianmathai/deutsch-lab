# Release checks

Use Node 24. Install with npm ci. Install Chromium with npx playwright install chromium. No private books are needed for validation. Run

```sh
npm run content:validate
npm run content:coverage
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
node scripts/audit.mjs
```

Vitest runs 21 tests in two suites covering German forms, spelling and alternatives, question IDs and references, scheduling, mastery, first attempts, goal arithmetic, persistence, migration, restoration and an interactive calculator.

Playwright starts a preview of the current dist at http://127.0.0.1:4181/deutsch-lab/. Rebuild before testing code edits. The ten checks cover a lesson, quiz and analytics, six viewport widths, offline access, a mistake with saved-answer refresh and scheduled review, calculator changes, export/reset/restore, hash links after reload, and mobile routes including all visual and lab panels, German and dark mode. The standalone tests regenerate DeutschLab.html, exercise offline lesson restoration, and follow both local index links. Set SHOTS to an external directory to capture the dashboard views.

| Check | Local Chromium result |
| --- | --- |
| App title, dashboard and primary action | Pass |
| Blank page or framework error screen | None observed |
| Browser console in layout and route tests | No warnings or errors |
| Dashboard horizontal overflow | None at 360, 390, 768, 1024, 1440 and 1920 px |
| Screenshot comparison | Inspected desktop, small desktop and phone |
| Saved answers and restored data | Pass |
| Cached lesson after disconnection | Pass |

Browser plugin not available. The project uses regular Playwright Chromium. Native mobile Safari, Firefox, assistive technology, voices on individual devices, real scanned input and hosted Actions are outside this run. Inspect keyboard focus and test with a screen reader before treating the interface as accessibility certified.
