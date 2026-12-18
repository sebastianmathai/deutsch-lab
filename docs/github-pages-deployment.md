# Publish to GitHub Pages

No remote is configured by the application. Publish only after approving the original summaries, examples and deployment.

1. Create a GitHub repository called deutsch-lab. Review git status, git ls-files and npm run content:validate. Confirm that resources and private-sources are absent from Git. Follow the local checks in testing.md.
2. In repository Settings → Pages select GitHub Actions as the build source. Review environment protection and branch permissions. Connect the approved repository as origin.
3. When ready to publish, push main or use Run workflow from the Actions page. Both operations can publish immediately. The workflow runs verification with read-only contents access. Only the deploy job receives Pages write and OIDC permissions. It uploads dist alone and consumes no source PDFs.
4. Open https://USERNAME.github.io/deutsch-lab/ and refresh the URL ending in /deutsch-lab/#/lesson/wechsel. Inspect the console, fonts, artwork, offline opt-in and navigation. Export a backup from the old origin before switching origins.
5. For updates, review content IDs and schema migrations, run the checks again and publish another authorized main revision. Close old tabs to activate the refreshed offline package. Revert the public commit through Git if a release must be rolled back. Preserve stored progress by testing backward compatibility.

Changing the repository name requires updating Vite base, the Playwright URL and the artifact base assertion. The service worker derives its scope from the app base. The artifact checker uses path and file-type restrictions, a known-image comparison and recognizable secret and source signatures. These checks complement manual review. They cannot detect arbitrary secrets hidden inside normal text.

The workflow uses official [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node), [upload-pages-artifact](https://github.com/actions/upload-pages-artifact) and [deploy-pages](https://github.com/actions/deploy-pages) actions.
