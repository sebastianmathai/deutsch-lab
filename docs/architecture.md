# Architecture

The Vite entry point src/main.tsx creates a React HashRouter, loads preferences before rendering, and splits secondary routes with React.lazy. The sidebar, mobile navigation, search and activity timer live in the shell. Zustand stores UI choices. IndexedDB is the durable store. Dexie live queries update the dashboard and tools after transactions.

## Content and data flow

1. Python extracts material into a directory ignored by Git. There is no import from that directory into the browser bundle.
2. src/content/topics.json is an authored catalog. Zod checks the records. The catalog loads together for bilingual search. Questions materialize and cache per topic. Mixed practice may load all question sets.
3. src/engines holds deterministic paradigms, scoring and calendar arithmetic. src/components contains shared fields, an adapted shadcn/ui button, diagrams and optional offline controls. src/features contains the eleven functional areas and lesson player.
4. Submitting a question saves the attempt, current quiz, achievement, mistake and schedule changes in one Dexie transaction. Incorrect attempts remain after resolution. Notes and personal cards use independent stores.
5. The version 1 to 2 migration extends preferences while retaining notes and attempts. Add a new Dexie version and a migration fixture for later changes. Backups have their own schema version. Unknown question IDs are rejected on restore. Avoid deleting IDs without mapping old backups.
6. Vite compiles Tailwind and local fonts. scripts/offline.mjs hashes the output and creates a scoped offline cache and manifest. The worker retires only its own previous asset caches on activation. It never writes to Dexie.

## Design changes

Edit src/style.css tokens in both themes and shared Button variants. Keep motion optional, text labels visible and diagram controls focusable. Check the smallest phone width before adding columns. See design.md for the visual record.
