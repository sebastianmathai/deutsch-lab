---
name: github-pages-deployment
description: Prepare static Pages deployment in DeutschLab.
---
# Workflow
Use a repository base path and hash routes. Build from the lockfile with official Actions and restrict deployment permissions.

## Validation
Test deep-link refresh, inspect dist and reject private files, raw extracts and secrets before upload. Publish only with authorization.

See [project guidance](../../../docs/github-pages-deployment.md).