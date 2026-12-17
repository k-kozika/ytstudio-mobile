# Verification notes by version

## v0.1.10 Subtitle editing after navigation

In a signed-in Studio session at a viewport width of 390px, we simulated selecting **Subtitles** while the left menu was opening. In v0.1.9, the 248px-wide menu stayed open after navigation. Tapping the center of a subtitle status hit a thumbnail in the navigation menu covering it.

In the saved copy of `studio/creatorstudio.js`, lines 86952–86954 and 87108–87110 skip a second attempt to close the menu during an opening or closing animation. At widths up to 1023px, if v0.1.10 receives `menu-link-tap` while the menu is opening, it waits for the animation to finish. If the menu is still open, it closes it with Studio's `nav-update-collapse-state`.

With the fix in place, we navigated quickly from **Video subtitles** to **Video details** and back. The menu closed in both directions. The tap target for subtitle status grew from 120px to 240px wide. With both regular clicks and simulated touch events, **Subtitles** in video details opened the editor. For a video without subtitles, **Add → Type manually** displayed a text field.

During one check, **Add** disappeared and returned when we tapped the status again. We couldn't reproduce this after waiting and retrying. The cause is unknown. We tried **Duplicate and edit** up to the prompt to overwrite existing subtitles, then canceled. We didn't enter, save, or publish subtitles. We haven't tested this on physical devices.

## v0.1.8 Viewer posts and the Go live menu item

### Community → Viewer posts

In a signed-in Studio session at 390px, Studio set the **Published** list to 824px wide, causing it to overflow by 434px on the right. On each resize, Studio sets the width to the larger of the combined minimum column widths and the parent width. The released script makes the rendered list fit its parent.

The **Published** list had 0px of horizontal overflow at 320, 390, 768, and 1024px. At 390px, switching to **Held** changed the assigned width to 780px while the rendered width stayed at 390px. Afterward, we switched back to **Published** and sorted by popularity again. Both lists were empty in the live interface, so we used [tests with anonymized posts](../tests/posts.spec.ts) to check long posts, author names, reasons for holding posts, selection, and action buttons.

### When Create → Go live disappears

Line numbers refer to the local copy of `studio/creatorstudio.js`. The code in the live Studio interface may vary by version.

| Situation                          | Behavior in the saved source                                                                                                                                                                                                                                                                                                |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The item is missing from the start | Lines 84954–84956 add the item only if `!_.Vec(Wa)` is true. Line 8736 excludes it when all three conditions hold — `enable_sandbox_fo_display` is enabled, channel retrieval succeeds, and the audience is `SANDBOX_AUDIENCE_SETTING_FOLLOWERS_ONLY`.                                                                      |
| The item has no link               | Lines 4256 and 84954–84956 omit `anchorUrl` in the content owner dashboard or when the channel ID is unavailable. Line 79618 also excludes disabled items from links. Lines 84974–84976 check visibility conditions and write permissions for **Create** itself.                                                            |
| Selecting the item closes the menu | Lines 62836–62840, 68261, 68288–68289, and 79560 handle the end of a touch through `tap`, `iron-activate`, and `onSelect`, in that order. At line 79613, an enabled standard item closes the dialog. Only keyboard activation opens the link directly. The selection handler at lines 84980–84981 has no branch for `live`. |
| The menu becomes hidden            | Lines 69284 and 69288 set `opened=false` and `aria-hidden=true`. Lines 69306–69307 schedule rendering. After the closing logic at lines 69749–69750, line 69295 sets `display:none`.                                                                                                                                        |

The live interface we checked had a link that opened in the same tab. In the previous version, simulating only the start and end of a touch selected the item and closed the menu, but the page stayed the same. Simulated events alone can't establish when a physical device generates the subsequent click.

In v0.1.8, a single-finger tap on a same-site Live Control Room link in the **Create** menu sends one click to the original element during touch-end handling and suppresses the subsequent click. This behavior applies only to those taps. Studio still generates the URL and checks permissions. In the live interface, a simulated touch sequence opened Live Control Room with one click. After navigating back, we could also open it with a regular click. At a viewport width of 320px, the recommendation card shrank from 382px to 300px and fit on screen.

We also tested taps in Chromium and WebKit using a simplified page with the saved CSS. We haven't tested on physical iPhones, iPads, or Android devices. We didn't approve or delete posts or start a live stream.

## v0.1.7 Real-time analytics and fixed widths

We temporarily applied the released script to a signed-in Studio session. In **Real-time subscriber count**, we verified that the channel name and count didn't overlap, that the chart could be shown and hidden, and that the date range menu opened. At 320px, the menu fit with 8px of space on each side.

In **Real-time performance**, we checked the 48-hour and 60-minute charts, the sort buttons, and switching between portrait and landscape. The charts stacked vertically at 320px and appeared side by side at 768px and 844px. Immediately after rotation, the charts briefly retained their previous width until Studio redrew them. After the redraw, neither the charts nor the table overflowed horizontally.

### Remeasuring the original 60 elements

We used the same simplified HTML, saved CSS, and 844px viewport height as in the [v0.1.6 fixed-width audit](fixed-width-audit.md). Each cell shows the element count before and after the fix for one browser engine. Chromium and WebKit gave identical results.

| Viewport width | Elements wider than the viewport | Elements 0–1px wide |
| -------------: | -------------------------------: | ------------------: |
|          320px |                           41 → 0 |               4 → 0 |
|          390px |                           37 → 0 |               4 → 0 |
|          768px |                           13 → 0 |               0 → 0 |
|         1024px |                            3 → 0 |               0 → 0 |

At 390px, the dispute rationale, appeal signature, and counter notification terms each expanded from 0px to 367px. In the Analytics group editor, the search field and selected items now stack vertically. The selected items column expanded from 1px to 390px.

The [regression tests](../tests/widths.spec.ts) and [CSV generator](../scripts/probe_widths.mjs) share the same [60 elements](../tests/width-cases.ts). We also used simplified pages to check long notifications, subtitle and language inputs, drag coordinates when cropping images, and the bottom edges of dialogs for face blur, permission migration, audio usage terms, memberships, and other features. Additional checks covered the live stream timeline and the display areas for policy training, account recovery, and CMS features.

The live views report had no video rows. We used [tests with anonymized data](../tests/realtime.spec.ts) to check row alignment with headings, layouts with and without the publication date column, and long video titles. Measuring 60 elements doesn't establish that every action on those screens works. Screens that depend on specific channel permissions or data remain untested, as do physical iPhones, iPads, and Android devices. We didn't submit claims, sign agreements, publish content, or start live streams.

## v0.1.6 Video list and copyright claims

In a temporary signed-in Studio tab, we expanded **Details & actions** at 320px and 390px. Icons inside links and icons used directly as buttons appeared at the same size. We could open the options menu on the far right.

From a video's restrictions, we opened **See details** and checked the claim overview, individual claim details, and action selection screen. At 390px and 1024px, measurements showed no horizontal scrolling in the body of the overview or individual claim details. We didn't select or submit an action or modify the video. We haven't tested on physical iPhones, iPads, or Android devices.

## v0.1.5 Dialogs

In a temporary signed-in Studio tab, we opened the metric picker from both the **+** button in the table and **Metrics** at the top. At 320px and 390px, **Apply** stayed in place as we narrowed the metric search results. We also checked that the dialog was centered at 768px, that we could select metrics from a comparison in landscape mode, and that **×** canceled the report and report source pickers.

Automated tests covered the older multi-column metric menu and a reduced viewport with the on-screen keyboard open. We haven't tested on physical iPhones, iPads, or Android devices.

## v0.1.4 Advanced mode

In a temporary signed-in Studio tab, we changed the date range, opened the custom date range calendar, searched for and applied metrics, selected metrics within a comparison, added and removed comparisons, and applied filters to the comparison side. We checked the layout at 320px, 390px, 768px, and 844px and simulated touch events on all four buttons added by the released script in the live interface. We didn't save any reports.

`tests/reports.spec.ts` covers controls being redrawn, interactions during comparisons, a comparison dialog that used to be hidden behind its backdrop, suggestions above and below the input field, and cases where Studio cancels a forwarded click immediately after a touch. We haven't tested on physical iPhones, iPads, or Android devices or checked behavior specific to on-screen keyboards.

## v0.1.3 Header

We temporarily applied the released script to a signed-in Studio session. The search field stayed visible after suggestions loaded. After we navigated to a video, search closed and we could press **Create**. We measured the left, right, and bottom edges of the notification panel at 320px, 390px, and 844px. The notification list was empty, so we used automated tests to check scrolling through a long list.

We simulated touch events in the live interface to test tapping a navigation link and then **Create** in quick succession. The script lets Studio handle taps normally. It suppresses the subsequent click from the same gesture only if a tap event occurred.

## v0.1.2 Verification coverage

We applied the built script to a temporary signed-in Studio tab and tested mainly at 320px and 390px. We also checked advanced mode at 768px. Coverage varied by screen and viewport width.

| Area                            | Checks in the live interface                                                                                                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation and video management | Dashboard, expanding video cards, **Show more** in video details, opening and closing editor settings, content widths for claims and clips, and opening and closing Settings                                      |
| Scheduling                      | Expanded scheduling under visibility in the video list, opened the calendar, moved to the next month, and canceled                                                                                                |
| Analytics                       | Channel and video insights, the advanced mode sidebar, comparison and metric pickers, and the positions of the first column and table body during horizontal scrolling                                            |
| Subtitles and Create            | Navigated from the subtitle list to a video. Simulated touch events to check that subtitle actions appeared and the Create menu stayed open                                                                       |
| Channel                         | Both tabs in Content detection and both in Customization, the audio landing page, music, sound effects, the library, Community, video comments, the monetization overview, and the initial Live Control Room view |

Automated tests in Chromium and WebKit cover showing and hiding subtitle inputs and editing tools, taps, short viewports, initial page load, and re-rendering in the single-page app. We haven't tested on physical iPhones, iPads, or Android devices or checked behavior specific to individual userscript managers. Publishing, saving, deleting, actual uploads, creating a live stream, and chat during a live stream also remain untested. For lists with no data, such as the content detection history, we checked the empty state.
