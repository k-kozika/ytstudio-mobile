# YouTube Studio fixed-width audit

This audit describes v0.1.6. The [before-and-after comparison](verification.md#v017-real-time-analytics-and-fixed-widths) covers the fixes in v0.1.7 and the new measurements for the same 60 elements. The commands at the end of this document measure the current build.

On 2026-12-17, we tested userscript v0.1.6 in Chromium and WebKit. We selected 60 elements from the candidates found in the saved Studio source, including potential usability problems and examples for comparison. **The highest priorities were the copyright forms and the Analytics group editor. At a viewport width of 390px, the input fields and the list of selected items had just 0–1px of usable width.**

| Viewport width | Elements wider than the viewport | Elements that shrank to 0–1px |
| -------------: | -------------------------------: | ----------------------------: |
|          320px |                               41 |                             4 |
|          390px |                               37 |                             4 |
|          768px |                               13 |                             0 |
|         1024px |                                3 |                             0 |

Both browser engines gave the same results. We counted child elements on the same screen separately. The 60 elements include areas with existing fixes and areas designed to scroll horizontally. These counts can't be used to estimate the defect rate across all screens.

## Controls that disappear

| Screen and element                                                | Width at 390px | Width at 768px | Cause and source                                                                                                                                                                                                           |
| ----------------------------------------------------------------- | -------------: | -------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copyright dispute rationale column                                |              0 |            376 | A 320px instruction panel next to `ytcr-dispute-rationale-flow-step .rationale` can't shrink. With 24px on each side and a 24px column gap, the layout needs 392px before the rationale gets any space. D 558386           |
| Appeal signature field                                            |              0 |            376 | `ytcr-appeal-rationale-flow-step .signature-container` uses `calc(100% - 344px)`. The terms and selection fields use the same rule. D 547480                                                                               |
| Counter notification terms                                        |              0 |            376 | `ytcr-counter-rationale-flow-step .terms` uses the same subtraction. The signature field shares this rule. D 550944                                                                                                        |
| Right column showing selected items in the Analytics group editor |              1 |            232 | `.YtaGroupEntityPickerLeftColumn` is 536px wide with `flex:none`. When the [existing width limit](../src/analytics.css#L84) brings the left column down to 390px, only the 1px border remains in the right column. L 34283 |

A check for horizontal overflow alone would miss all four elements. On narrow screens, the copyright forms should move the instructions below the fields and give the signature and terms the full content width. The Analytics editor could stack search and selected items vertically or let users switch between the two lists while keeping the selection count visible.

## 37 elements wider than 390px

Widths are in CSS pixels and include padding and borders. For notifications, we measured the grid's scroll width. Source references use the file codes listed below and column numbers in the original files. When no line number appears, the reference is on line 1. Multiple measurements and references correspond in order from left to right.

### Common actions and subsequent editing steps

| Screen                                                                                      |  Measured width | Source and notes                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------- | --------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preview after choosing to trim a segment or remove a song from a copyright claim            |             462 | D 571553, 567366. `ytcr-editing-tool-dialog` overrides the player width. The switch uses the same variable, and the body has 56px of space on each side. The [fixes for the overview, matched segments, and action selection](../src/claims.css#L9) don't cover this preview.                                          |
| Signature field on the overview shared by copyright workflows                               |             427 | D 29256. `ytcr-overview-flow-step #signature`                                                                                                                                                                                                                                                                          |
| Likeness actions in Content detection, matched face segments, and protection settings       | 512 / 600 / 500 | C 8570, D 39523, C 44934. The audio timestamp column also has a fixed width of 400px. These screens are separate from the detection list.                                                                                                                                                                              |
| Single notification row                                                                     |             448 | D 925029, 925248. `.ytcpInboxItemHost` allocates 400px for content and 48px for actions. The content itself uses 5 fixed columns. At 390px, the [notification panel](../src/shell.css#L154) has a maximum width of 374px. The [previous check in the live interface](verification.md#v013-header) had 0 notifications. |
| Video picker and the left column of the multi-select picker used to add videos to playlists |       872 / 586 | D 451371, 1338274. The measurement for `ytcp-video-pick-dialog #inner-dialog` is the width of the `ytcp-dialog` host. The width of the visible panel inside still needs verification. `ytcp-multi-entity-picker #left-column` can't shrink.                                                                            |
| Title and thumbnail A/B test setup and thumbnail results panel                              |       683 / 960 | D 669859, B line 192 column 413879. Setup needs at least 603px plus space on both sides. A supplementary column adds at least 334px when present. The results panel uses `PAthumbnail_p13n_results`.                                                                                                                   |
| Metadata section and media row when adding or editing subtitles and languages               |       577 / 545 | L 1428427, 1428983. `.ytgnLanguageDialogMetadataSection` needs 545px plus space on both sides. This is a separate implementation from `ytgn-editor-dialog` and the subtitle timeline.                                                                                                                                  |
| Link image picker in the video editor                                                       |             952 | D 1270688. The minimum width of `ytve-link-icon-pick-dialog .cards` still applies when the outer dialog shrinks.                                                                                                                                                                                                       |
| Channel banner warning and parent of the image editor canvas                                |       948 / 600 | L 1457759, B line 192 column 112907. The banner warning content is 900px wide. Coordinate mapping and scroll limits in the image editor still need verification.                                                                                                                                                       |
| Left pane in comment moderation settings                                                    |             600 | B line 192 column 35066. `.ytcpMiniAppCommentModerationSettingsLeftWrapper` is separate from regular comment rows and the settings menu.                                                                                                                                                                               |
| Podcast RSS input and import content area                                                   |       498 / 610 | D 1630067, 1620997. Other rules specify 576px for ownership verification and 530px for the episode column.                                                                                                                                                                                                             |

### Analytics, live streaming, monetization, and other screens

| Screen                                                                                      |   Measured width | Source and notes                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------- | ---------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Analytics media kit and subscriber count display                                            |       1120 / 800 | L 525928, `#main-area.yta-explore-subscribers`. Limit media kit changes to the screen layout to preserve the PDF layout. The subscriber count already supports [scrolling within its container](../src/analytics.css#L72). It's unclear whether it widens the entire page. |
| Duplicating a live stream, managing inputs, and configuring inputs                          |  600 / 640 / 640 | L 1247689, 1263180, 1278654. `ytls-duplicate-broadcast-renderer` and `ytls-ingestion-*-renderer`                                                                                                                                                                           |
| Live highlight editor, segment selection, and post-stream summary                           |  680 / 680 / 528 | L 1301909, 1285974, 1321886. Other rules specify 456px for the preview and 632px for the timeline.                                                                                                                                                                         |
| Inspiration input, idea details row, and style picker                                       |  901 / 845 / 512 | V 86456, 77687, 98993. The [feed and dialog containers](../src/sections.css#L59) have width limits. Their children specify 864px, 811px, and 512px.                                                                                                                        |
| Ad suitability self-certification notice, monetization application, and Watch Page Ads card |  864 / 738 / 780 | D 1009903, L 835364, 845431. Self-certification questions also have a 539px width rule.                                                                                                                                                                                    |
| Shopping product selection results, brand deal status card, and full-width dashboard row    | 538 / 925 / 1301 | D 184299, L 586538, 609221. Availability depends on feature eligibility and the channel.                                                                                                                                                                                   |
| Asset group filter for content owners and side-by-side claim history                        |       512 / 1086 | L line 6493 column 199, M 153393. Initialization sets `style.width` on the filter. The history measurement applies only to the side-by-side view.                                                                                                                          |

### 4 additional elements wider than 320px

- Content under dispute measured 368px (D 559860).
- Hashtag suggestions measured 360px (B line 192 column 483301).
- The settings column on the webcam standby screen measured 384px (L 1040188).
- The explanation of the reason for comment moderation measured 384px (B line 124 column 6482).

These elements may also overflow at 390px, depending on the spacing inside their parents.

## Fixed widths that shrink and candidates still to check

The [shared modal fix](../src/shell.css#L65) removes `min-width` and limits the inner `tp-yt-paper-dialog` to the viewport width. On a simplified page at 390px, the quick editor for video titles shrank from 488 to 390px, visibility settings from 620 to 382px, and the playlist and channel pickers from 960 to 390px. Studio's own `max-width` reduced the webcam menu from 648 to 374px.

In the counter notification video picker, Flexbox shrank the left column from its specified 1200px to 301px when the content was short. In the playlist video list footer, `width:max-content` immediately follows the 600px declaration. Both cases still need testing with long titles and real data.

The following candidates also appeared in the source. They fall outside the set of 60 elements measured above.

- The face blur picker `ytve-face-selection-dialog`, subtitle editor `ytgn-editor-dialog`, and monetization agreement `ytpp-signup-contract-dialog` all specify a minimum width of 896px through attributes. The outer frame alone doesn't tell us how the contents fit.
- The channel permissions migration dialog `ytcp-permissions-migration-dialog` specifies 704px. The Audio Library usage terms dialog `ytmus-creation-usage-terms-dialog` specifies 768px. The membership level and perk dialogs `ytsp-tier-dialog` and `ytsp-offer-dialog` specify 960px.
- The policy training question area `yttou-policy-training-question-renderer` specifies 560px. The account recovery dialog `yttou-ato-cleanup-dialog` specifies 960px, with an inner table of 840–864px.
- For content owners, `ytcms-immersive-launcher` and the package and metadata comparison views have a minimum width of 1024px. Check these separately from the standard creator screens.

## Scope and reproduction

The audit covered `studio/creatorstudio.css`, `studio/creatorstudio.js`, and 41 files in `studio/modules/`. Of those module files, 23 contain embedded CSS. In the tables above, B refers to `creatorstudio.css`. The other codes refer to files in `studio/modules/`.

| Code | File                                                              |
| ---- | ----------------------------------------------------------------- |
| D    | `dialogs.js`                                                      |
| L    | `live_streaming,analytics,other_sections,channel_monetization.js` |
| C    | `channel_copyright.js`                                            |
| V    | `video_list.js`                                                   |
| M    | `cms.js`                                                          |

The [extraction script](../scripts/audit_widths.py) used 300px as a general threshold and identified 1,507 distinct source locations. Each file, line, and column combination is unique. Line and column numbers start at 1 in the original source. The results include old and new implementations of the same feature, shared components, and values overridden by other declarations.

| CSV category | Count | Selection criteria                                                                                                              |
| ------------ | ----: | ------------------------------------------------------------------------------------------------------------------------------- |
| literal      |   748 | CSS declarations for `width` (584) and `min-width` (164). Of these, 348 and 112 respectively exceeded 390px.                    |
| expression   |    43 | Width expressions or variable fallbacks containing large pixel values                                                           |
| variable     |    75 | CSS custom properties that specify widths                                                                                       |
| layout       |    60 | Flexbox base sizes and grid columns, including groups of small fixed columns with a large combined width, as in notifications   |
| attribute    |   210 | Numeric template attributes, including canvas rendering resolutions. There were 196 instances of `min-width` and 14 of `width`. |
| script       |   371 | Numeric settings such as `minWidth`, `style.width`, and `dialogWidth`, including configuration objects and initial values       |

The [browser measurements](../scripts/probe_widths.mjs) used the [existing test environment](../tests/fixture.ts) to load the saved CSS and the built script into simplified, anonymized HTML. We rounded each element's outer width to the nearest CSS pixel. For notification rows alone, we measured the scroll width required by the grid. Every viewport was 844px tall. Comparing widths against the entire viewport can underestimate clipping caused by parent spacing, adjacent columns, or the element's position.

```sh
pnpm run build
python3 scripts/audit_widths.py > dist/fixed-width-sources.csv
node scripts/probe_widths.mjs > dist/fixed-width-probes.csv
```

We used Node.js 26, Python 3, and Playwright's Chromium and WebKit browsers. See the [setup instructions](development.md). The next build regenerates `dist/`. We didn't run the saved Studio JavaScript.

This audit didn't cover signed-in Studio sessions, physical smartphones, or the conditions that determine when each feature appears. The static scan had limited coverage of standalone `max-width` rules, runtime values, flexible units, the combined widths of multiple small elements, modules missing from the snapshot, external frames, and video player internals.
