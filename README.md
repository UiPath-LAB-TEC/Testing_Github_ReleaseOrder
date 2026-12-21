# UiBank Loans: right test, right release

A demo of one product team that keeps the app and its UiPath tests on the same branch, with one pipeline.
It shows what happens when two changes overlap and are released out of order.

- `webapp/`: the UiBank Loans app (a static site, deployed per branch and per pull request to GitHub Pages).
- The repository root: the UiPath Studio test project (`project.json`, `Tests/`, `Workflows/`).
- `.github/workflows/test-cloud.yml`: the pipeline.

## What the pipeline does

For every pull request, and for every push to `main`:

1. Deploys that branch's copy of the app to `https://<owner>.github.io/<repo>/<branch or pr-N>/`.
2. Packs **that branch's** test project as a new package version, uploads it to Orchestrator and runs every
   test in it against that copy of the app, in UiPath Test Cloud.
3. Posts the results, including the package version and the app address, on the pull request and in the job summary.
   A failed test fails the check.

With branch protection on `main` ("Require status checks to pass" with *Test this branch with its own tests*, and
"Require branches to be up to date before merging"), a change can only be merged after it has been tested
together with everything already on `main`.

## Setup

- **Secrets:** `UIPATH_CLIENT_ID` and `UIPATH_CLIENT_SECRET`. They come from an external application that can
  run tests in Test Manager and upload packages to Orchestrator.
- **Variables:**
  - `UIPATH_URL` (for example `https://cloud.uipath.com`)
  - `UIPATH_ORG`
  - `UIPATH_TENANT`
  - `TM_PROJECT_KEY` (the Test Manager project)
  - `TEST_FOLDER` (the Orchestrator folder with test robots)
- **Pages:** Settings > Pages > Deploy from a branch > `gh-pages` / (root).
