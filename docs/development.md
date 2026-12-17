# Building and testing

## Build

You'll need Node.js and pnpm. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm run build
```

The build produces a single file, `dist/youtube-studio-mobile.user.js`. Follow the [installation instructions](../README.md#installation) to load it into your browser.

Use the same file for Greasy Fork. The build keeps JavaScript and CSS unminified and preserves line breaks in the embedded stylesheet so readers can inspect it before installation. See the [Greasy Fork posting rules](https://greasyfork.org/en/help/code-rules).

## GitHub Actions

Each branch push builds every commit in the push. Download the artifact named `youtube-studio-mobile-<commit SHA>` from the workflow run.

Pushing a tag that starts with `v` publishes a GitHub Release with `youtube-studio-mobile.user.js` attached. Set the version in `package.json` before tagging, since it supplies the userscript's `@version`.

## Test

```sh
pnpm exec playwright install chromium webkit
pnpm test
```

`pnpm test` runs type checks and builds the script, then loads the built file in Playwright. If needed, set the `WEBKIT_EXECUTABLE_PATH` environment variable to point to the WebKit executable.

The `studio/` directory contains a snapshot of the Studio frontend for reference. The tests apply the saved CSS to anonymized HTML. The checks in `tests/studio.spec.ts` also verify that templates for dates, subtitles, audio, analytics, and other features contain the expected elements and column definitions. The tests handle network requests locally and never execute the saved Studio JavaScript. No sign-in is required.

The [verification notes by version](verification.md) describe which actions were checked in the live Studio interface and which remain untested.
