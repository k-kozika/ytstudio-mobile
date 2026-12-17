# Changelog

This changelog summarizes the main features and changes documented in the verification notes for each version.

## v0.1.13

Closing **New removal request** in **Content detection** now keeps the mobile layout.

## v0.1.12

Added the Apache License 2.0 to the repository and declared `Apache-2.0` in the userscript metadata.

## v0.1.11

The published userscript now preserves formatting in both JavaScript and CSS for easier review on Greasy Fork. GitHub Releases now include the built userscript.

## v0.1.10

Fixed an issue where selecting a page while the left menu was opening left the menu covering parts of the new page, including subtitle fields. Enlarged the tap targets for status labels in each video's subtitle list.

[Subtitle editing after navigation](docs/verification.md#v0110-subtitle-editing-after-navigation)

## v0.1.9

Removed the **Chat** and **Back to preview** buttons from Live Control Room. At widths up to 1023px, chat now appears below the preview when enabled.

## v0.1.8

Under **Community → Viewer posts**, the Published and Held lists, filters, and empty states now fit the screen width. Fixed an issue where tapping **Create → Go live** only closed the menu. Also fixed an overflowing recommendation card in Live Control Room.

[Viewer posts and the Go live menu item](docs/verification.md#v018-viewer-posts-and-the-go-live-menu-item)

## v0.1.7

The real-time subscriber count and views reports now fit the screen width. Adjusted fields that still had fixed widths in copyright forms, group editing, notifications, language editing, video selection, Live Control Room, monetization, and other screens. When cropping a channel image, the script now maps coordinates from the scaled preview back to the original image.

[Before-and-after measurements and test coverage](docs/verification.md#v017-real-time-analytics-and-fixed-widths)

## v0.1.6

Standardized icon sizes in **Details & actions** in the video list. The copyright claim overview, individual claim details, and action selection screen now fit the screen width.

[Video list and copyright claims](docs/verification.md#v016-video-list-and-copyright-claims)

## v0.1.5

In advanced mode, the metric picker now fills the screen at widths up to 639px and opens in a centered dialog at 640–1119px. **Apply** stays at the bottom as you narrow the search results.

[Dialog verification](docs/verification.md#v015-dialogs)

## v0.1.4

In Analytics [advanced mode](docs/analytics.md), you can now change the date range, metrics, filters, and comparisons directly below the report name.

[Advanced mode verification](docs/verification.md#v014-advanced-mode)

## v0.1.3

The search field now stays visible while suggestions are open. Search closes when you navigate to a video. Adjusted notification panel spacing and how navigation links and the **Create** button handle taps.

[Header verification](docs/verification.md#v013-header)

## v0.1.2

By this release, video cards, the scheduling calendar, subtitles, and Analytics comparison tables were among the features that worked on narrow screens.

[Verification coverage](docs/verification.md#v012-verification-coverage)
