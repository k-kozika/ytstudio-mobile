# YouTube Studio for Mobile

[![Greasy Fork Downloads](https://img.shields.io/greasyfork/dt/611413?label=Greasy%20Fork)](https://greasyfork.org/scripts/611413) [![Build and release userscript](https://github.com/k-kozika/ytstudio-mobile/actions/workflows/build.yml/badge.svg)](https://github.com/k-kozika/ytstudio-mobile/actions/workflows/build.yml)

This userscript makes the web version of YouTube Studio easier to use on smartphones and in narrow desktop windows. The layout adapts to the window width. Touch controls also work on wider screens, including iPads in landscape mode.

| before | after |
| --- | --- |
| <img width="300" alt="before" src="https://github.com/user-attachments/assets/8ff5e64d-05a6-44b0-af1e-cd8d9e6d3a9a" width="300" /> | <img width="300" alt="after" src="https://github.com/user-attachments/assets/3c87c373-3058-4ec3-ae1d-c5f7f857dd2b" />|



## Installation

1. Get the [`youtube-studio-mobile.user.js`](https://github.com/k-kozika/ytstudio-mobile/releases/latest/download/youtube-studio-mobile.user.js) file.
   You can either build it locally by following the [build instructions](docs/development.md), or get it from [Greasy Fork](https://greasyfork.org/scripts/611413).

2. Import the downloaded file into your userscript manager. If you've never used a UserScript before, start by installing manager in a compatible app or browser extension:

- iOS / iPadOS (Safari): [Userscripts](https://apps.apple.com/app/id1463298887)
- Android (Firefox): [Violentmonkey](https://addons.mozilla.org/firefox/addon/violentmonkey/)

3. Allow the script to run on `studio.youtube.com` and reload [YouTube Studio](https://studio.youtube.com/). If you only see a prompt to use the app, request the desktop site in your browser.

To update an older version, replace the existing “YouTube Studio Mobile” script with the new file and reload any open Studio tabs.

To restore the original layout, disable the script and reload the page.

## Documentation

- [Features and controls by screen](FEATURES.md)
- [Adjusting reports in Analytics advanced mode](docs/analytics.md)
- [Design and limitations](docs/design.md)
- [Building and testing](docs/development.md)
- [Changelog](CHANGELOG.md)
- [Verification notes by version](docs/verification.md)
