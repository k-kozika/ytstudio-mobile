# YouTube Studio for Mobile

This userscript makes the web version of YouTube Studio easier to use on smartphones and in narrow desktop windows. The layout adapts to the window width. Touch controls also work on wider screens, including iPads in landscape mode.

## Installation

1. Get the `youtube-studio-mobile.user.js` file. If you don't have a copy, follow the [build instructions](docs/development.md) to generate it.
2. On iPhone or iPad, import the file into a Safari extension that supports userscripts. On Android, use a browser or extension that supports userscripts. You can also create a new script and paste in the entire contents of the file.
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
