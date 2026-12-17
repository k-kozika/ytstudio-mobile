import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { extra, fit, studio } from "./fixture";

// Check the parts used below against the shipped Polymer templates, including
// the elements that aren't present in the old page layouts. Never eval a bundle.
test("snapshot contains the template paths used by the mobile layouts", () => {
  const templates: [string, string, string[]][] = [
    [
      extra,
      "yta-explore-subscribers",
      [
        "header-rectangle",
        "counter-area",
        "time-peeker-row",
        "yta-cumulative-subscribers-chart",
      ],
    ],
    [
      extra,
      "yta-explore-latest-activity",
      [
        "channel-charts",
        "hourly-table-header",
        "minutely-table-header",
        "yta-explore-latest-activity-row",
      ],
    ],
    [
      extra,
      "yta-explore-latest-activity-row",
      [
        "row-container",
        "debug-hourly-total",
        "debug-minutely-total",
        "yta-tiny-chart",
      ],
    ],
    [
      extra,
      "ytls-input-time-range-renderer",
      ["scroll-area", "timeline", "start-marker", "end-marker"],
    ],
    [
      "dialogs",
      "ytcr-dispute-rationale-flow-step",
      ["rationale", "info-container"],
    ],
    [
      "dialogs",
      "ytcr-editing-tool-dialog",
      ["ytcr-claim-tool-edit-preview", "continue-button"],
    ],
    [
      "creatorstudio",
      "ytcp-date-picker",
      ['id="control-area"', 'id="next-month"', "<ytcp-scrollable-calendar"],
    ],
    [
      "dialogs",
      "ytcp-datetime-picker",
      ["scheduled-info-container", "datepicker-trigger", "timezone-trigger"],
    ],
    [
      "dialogs",
      "ytcr-video-home-dialog",
      ["video-title", "close-button", "ytcr-video-home-section"],
    ],
    [
      "dialogs",
      "ytcr-video-content-list-row",
      ["content-title", "content-type", "impact-container", "action-buttons"],
    ],
    [
      "dialogs",
      "ytcr-video-content-details-dialog",
      ["video-preview", "video-metadata", "impact-list", "actions-button"],
    ],
    [
      "dialogs",
      "ytcr-video-content-preview",
      ["preview-container", "ytcp-html5-video-player"],
    ],
    [
      "dialogs",
      "ytcr-video-actions-dialog",
      ["action-card-container", "action-header", "cancel-button"],
    ],
    [
      "dialogs",
      "ytve-captions-editor-modal",
      ['id="secondary-header"', "<ytve-editor", 'id="scrollbar"'],
    ],
    [
      "dialogs",
      "ytve-editor",
      [
        'id="panels"',
        'id="panel-container"',
        'id="preview-panel"',
        'id="timeline-section"',
      ],
    ],
    [
      extra,
      "ytmus-storefront-section",
      [
        "scroll-container",
        "content-wrapper",
        "<ytmus-search-page",
        "<ytmus-storefront-player",
      ],
    ],
    [
      extra,
      "ytmus-entity-list-item-track",
      [
        "row-container",
        "columnStyle.artwork.classes",
        "columnStyle.waveform.classes",
        "columnStyle.actions.classes",
      ],
    ],
    [
      extra,
      "ytcp-channel-editing-section",
      ["<ytcp-primary-action-bar", 'slot="secondary"', 'id="publish-button"'],
    ],
    [
      extra,
      "ytgn-channel-translations-list",
      ["<ytcp-table-header", "<ytgn-video-row", 'id="footer-container"'],
    ],
    [
      extra,
      "ytgn-video-translation-hover-cell",
      ["cell-container", "hover-items-container", "showHoverItems"],
    ],
    [
      extra,
      "yta-explore-page",
      [
        "collapse-expand-icon",
        "sidebar-container",
        "page-inner-container",
        "report-header",
      ],
    ],
    [
      extra,
      "yta-explore-sidebar",
      [
        "add-comparison-button",
        "remove-comparison-button",
        "metric-picker",
        "primary-comparison-metric-picker",
        "secondary-comparison-metric-picker",
        "focus-time-picker",
        "comparison-time-picker",
        "main-filter-bar",
        "focus-filter-bar",
        "comparison-filter-bar",
      ],
    ],
    [extra, "yta-time-picker", ["picker-trigger", "picker-menu"]],
    [
      extra,
      "yta-explore-column-picker-dropdown",
      ["column-picker-trigger", "column-picker-dialog"],
    ],
    [
      extra,
      "yta-explore-column-picker-dialog",
      [
        "search-bar",
        "picker-group",
        "multi-selection-option-row",
        "apply-button",
      ],
    ],
    [
      extra,
      "yta-explore-table-header",
      ["add-metric-icon", "openMetricPicker"],
    ],
    [
      extra,
      "yta-explore-mega-metric-menu",
      [
        "dialog-content",
        "metric-group-title",
        "metric-title-container",
        "onMetricTapped",
      ],
    ],
    [
      extra,
      "yta-explore-comparison-picker-dialog",
      ["tp-yt-paper-radio-group", "add-button", "cancel-button"],
    ],
    ["creatorstudio", "ytcp-filter-bar", ["ytcp-chip-bar", "ytcp-text-menu"]],
    [
      "creatorstudio",
      "ytcp-text-menu",
      [
        'on-iron-activate="onSelect"',
        "has-anchor",
        'href$="[[item.anchorUrl]]"',
      ],
    ],
    [
      "creatorstudio",
      "ytcp-entity-page",
      ['on-menu-link-tap="onLeftNavMenuLinkTap"', 'id="nav-drawer"'],
    ],
    [
      extra,
      "ytgn-video-translation-cell-captions",
      ["captions-hover-cell-container", "ytgn-video-translation-hover-cell"],
    ],
    [
      "creatorstudio",
      "ytcp-chip-bar",
      ["chip-and-bar", "ytcp-chip", "text-input"],
    ],
    [
      "creatorstudio",
      "ytcp-date-period-picker",
      ["start-date", "end-date", "control-area", "buttons"],
    ],
    [
      "channel_copyright",
      "ytcr-management-page",
      ["left-fixed-width-sticky-header", "ytcr-management-section"],
    ],
  ];
  const bundles = new Map<string, string>();
  for (const [name, host, parts] of templates) {
    const path =
      name === "creatorstudio"
        ? "studio/creatorstudio.js"
        : "studio/modules/" + name + ".js";
    if (!bundles.has(path)) bundles.set(path, readFileSync(path, "utf8"));
    const source = bundles.get(path)!;
    const start = source.indexOf("css_build_scope:" + host + "--\\x3e");
    expect(start, host).toBeGreaterThan(0);
    const markup = source.slice(start, source.indexOf("');", start));
    for (const part of parts)
      expect(markup.includes(part), host + " / " + part).toBeTruthy();
  }
  const main = bundles.get("studio/creatorstudio.js")!;
  for (const part of [
    "ytcpAppHeaderCreationMenu",
    'value:"live",anchorUrl:',
    "channel.live_streaming",
    "nav-update-collapse-state",
    "animating-nav",
    "menu-link-tap",
    "ytcpPostSectionContentStuckToLeftHeader",
    "ytcpPostRowRowContainer",
    "ytcpPostRowPostActionsContainer",
    "selection post author date comments likes",
    '"selection","post","review-reason"',
  ])
    expect(main.includes(part), part).toBeTruthy();
});

async function widths(page: Page, selectors: string) {
  for (const width of [320, 390, 768, 844]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 740 });
    await fit(page, "body," + selectors);
  }
}

test("Create receives one activation per touch and remains operable with a mouse", async ({
  page,
}) => {
  await studio(
    page,
    `<header class="ytcpAppHeaderHeader">
    <ytcp-button class="ytcpAppHeaderCreateIcon"><button>Create</button></ytcp-button>
    </header><div role="menu" hidden><button>Upload</button></div>`,
  );
  const create = page.getByText("Create");
  await create.evaluate((el) => {
    const menu = document.querySelector<HTMLElement>("[role=menu]")!;
    // Like Polymer, dispatch tap synchronously with the original touchend.
    el.addEventListener("touchend", (preventer) =>
      el.dispatchEvent(
        new CustomEvent("tap", { bubbles: true, detail: { preventer } }),
      ),
    );
    for (const event of ["tap", "click"])
      el.addEventListener(event, () => {
        menu.hidden = !menu.hidden;
      });
  });
  await create.tap();
  await expect(page.getByRole("menu")).toBeVisible();
  await create.click();
  await expect(page.getByRole("menu")).toBeHidden();
  await create.tap();
  await expect(page.getByRole("menu")).toBeVisible();
});

test("schedule fields and calendar fit even with a stale popup anchor and a short viewport", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-video-visibility-edit-popup>
    <tp-yt-paper-dialog class="ytcp-video-visibility-edit-popup" id="dialog"
      style="display:block;position:fixed;left:12px;top:440px;min-width:620px">
      <ytcp-video-visibility-select class="ytcp-video-visibility-edit-popup">
        <div id="second-container" class="ytcp-video-visibility-select">
          <ytcp-visibility-scheduler class="ytcp-video-visibility-select">
            <ytcp-datetime-picker><div class="scheduled-info-container ytcp-datetime-picker">
              <div class="date-timezone-container ytcp-datetime-picker"><button id="datepicker-trigger">Date</button></div>
              <div style="width:136px"><input aria-label="Time" style="width:100px"></div>
              <button class="timezone-trigger ytcp-datetime-picker" style="width:143px">Time zone</button>
            </div></ytcp-datetime-picker>
          </ytcp-visibility-scheduler>
        </div>
      </ytcp-video-visibility-select>
    </tp-yt-paper-dialog></ytcp-video-visibility-edit-popup>
    <ytcp-date-picker hidden>
      <tp-yt-paper-dialog class="ytcp-date-picker" id="dialog"
        style="display:flex;position:fixed;left:57px;top:635px;max-height:100px">
        <div class="ytcp-date-picker" id="control-area"><form class="ytcp-date-picker"><input></form>
          <button id="next-month">Next</button></div>
        <ytcp-scrollable-calendar class="ytcp-date-picker" id="calendar">
          <div class="calendar-container ytcp-scrollable-calendar">
            <div class="calendar-header ytcp-scrollable-calendar">Week</div>
            <div id="calendar-main" class="ytcp-scrollable-calendar">
              <div class="calendar-week ytcp-scrollable-calendar">
                ${Array.from({ length: 7 }, (_, i) => '<button class="calendar-day ytcp-scrollable-calendar">' + (i + 1) + "</button>").join("")}
              </div><div style="height:800px"></div>
            </div>
          </div>
        </ytcp-scrollable-calendar>
      </tp-yt-paper-dialog>
    </ytcp-date-picker>`,
    ["dialogs"],
  );
  await widths(
    page,
    "ytcp-video-visibility-edit-popup #dialog,#second-container,.scheduled-info-container",
  );
  await page
    .locator("#datepicker-trigger")
    .evaluate((el) =>
      el.addEventListener("click", () =>
        document.querySelector("ytcp-date-picker")!.removeAttribute("hidden"),
      ),
    );
  await page.locator("#datepicker-trigger").tap();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("ytcp-date-picker #dialog")).toBeInViewport({
      ratio: 0.99,
    });
    await expect(page.locator(".calendar-day").last()).toBeInViewport({
      ratio: 1,
    });
    await fit(
      page,
      "ytcp-date-picker #dialog,#control-area,#calendar-main,.calendar-week",
    );
  }
  await page.locator(".calendar-day").last().tap();
});

test("advanced report, filters, metrics footer and graph fit while only the table scrolls", async ({
  page,
}) => {
  await studio(
    page,
    `<yta-explore-dialog><ytcp-dialog><tp-yt-paper-dialog id="dialog" class="ytcp-dialog"
    style="display:flex;height:100dvh;flex-direction:column;position:fixed;inset:0">
    <yta-explore-deep-dive><yta-explore-page>
      <header class="yta-explore-page"><button id="collapse-expand-icon" class="yta-explore-page">Menu</button>
        <h2 class="explore-page-title yta-explore-page">Advanced mode</h2>
        <div class="top-navigation yta-explore-page">Content</div>
        <div id="icon-buttons-right" class="icon-buttons yta-explore-page"><button>Close</button></div>
      </header>
      <div id="page-container" class="yta-explore-page">
        <div id="sidebar-container" class="yta-explore-page" hide-sidebar>Filters</div>
        <div id="page-inner-container" class="yta-explore-page">
          <div class="report-header yta-explore-page"><div class="report-title yta-explore-page">Content</div>
            <div class="toggle-and-export-buttons-area yta-explore-page" style="width:261px">Export</div>
          </div>
          <div class="content-container yta-explore-page"><div class="scrollable yta-explore-page">
            <div id="scrollable-content-container" class="yta-explore-deep-dive">
              <div id="chart-header-container" class="yta-explore-deep-dive">
                <ytcp-select class="picker yta-explore-deep-dive" style="width:180px">Chart</ytcp-select>
                <ytcp-select class="picker yta-explore-deep-dive" style="width:152px">Daily</ytcp-select>
              </div>
              <yta-explore-timeline class="yta-explore-deep-dive"><div class="chart-container yta-explore-timeline"></div></yta-explore-timeline>
              <div class="table-container yta-explore-deep-dive"><yta-explore-table style="display:block"><div class="table yta-explore-table">
                <div style="width:1094px">Metrics</div></div></yta-explore-table></div>
            </div>
          </div></div>
        </div>
      </div>
    </yta-explore-page></yta-explore-deep-dive>
  </tp-yt-paper-dialog></ytcp-dialog></yta-explore-dialog>
  <yta-explore-column-picker-dialog>
    <tp-yt-paper-dialog class="inline ytcp-dialog" id="dialog"
      style="display:flex;flex-direction:column;position:fixed;top:114px;left:16px;height:568px;z-index:10">
      <div id="content" class="yta-explore-column-picker-dialog"><div style="height:640px">Metrics</div></div>
      <div class="footer ytcp-dialog"><button id="apply-button">Apply</button></div>
    </tp-yt-paper-dialog>
  </yta-explore-column-picker-dialog>`,
    [extra],
  );
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await fit(
      page,
      "body,yta-explore-page,#page-container,#page-inner-container,#scrollable-content-container,header,.report-header",
    );
    await expect(page.locator("#apply-button")).toBeInViewport({ ratio: 1 });
    expect(
      (await page.locator(".chart-container").boundingBox())!.height,
    ).toBeGreaterThan(135);
    expect(
      await page
        .locator("yta-explore-table")
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeGreaterThan(100);
  }
});

test("storefront search, effects, track actions and pagination reflow inside the scroll pane", async ({
  page,
}) => {
  const footer = `<ytcp-table-footer><div id="page-control-container" class="ytcp-table-footer">
    <span>Rows per page</span><ytcp-select id="page-size" class="ytcp-table-footer">25</ytcp-select>
    <span class="page-description ytcp-table-footer">1 – 25 of 100</span>
    ${'<ytcp-icon-button class="ytcp-table-footer" style="width:40px">Next</ytcp-icon-button>'.repeat(4)}
  </div></ytcp-table-footer>`;
  const song = (sfx: boolean) => `<ytmus-entity-list-item-track>
    <div class="ytmus-entity-list-item-track" id="row-container">
      <div class="artwork-column column-container" style="min-width:48px;padding-left:12px;padding-right:20px">
        <ytmus-play-button class="ytmus-entity-list-item-track"><button>Play</button></ytmus-play-button></div>
      <div class="column-container ${sfx ? "sfx-title-column" : "title-column"}"
        style="min-width:174px;max-width:174px;flex:0 0 174px;padding-right:20px">Title and artist</div>
      <div class="column-container ${sfx ? "sfx-category-column" : "mood-and-genre-column"}" style="min-width:120px">Genre</div>
      <div class="column-container waveform-column" style="min-width:80px">Waveform</div>
      <div class="column-container duration-column">2:36</div>
      <div class="column-container actions-column ytmus-entity-list-item-track" style="min-width:198px">
        <button>License</button><button>Download</button>
      </div>
    </div></ytmus-entity-list-item-track>`;
  await studio(
    page,
    `<ytmus-storefront-section style="height:100dvh;--ytcp-grid-full-width:864px;--ytcp-grid-size:12;--ytcp-grid-col-width:50px">
    <div class="scroll-container ytmus-storefront-section"><div class="content-wrapper ytmus-storefront-section">
      <div class="content ytmus-storefront-section">
      <ytmus-search-page>
        <header class="ytmus-search-page"><h1 class="ytmus-search-page">Music</h1>
          <div class="search-bar-container ytmus-search-page"><ytmus-search-bar><input aria-label="Search"></ytmus-search-bar></div>
          <div class="search-filters ytmus-search-page"><ytcp-filter-bar>Filter</ytcp-filter-bar></div>
        </header>
        <ytmus-search-results-table><div class="table-contents">${song(false)}${song(true)}</div>${footer}</ytmus-search-results-table>
      </ytmus-search-page></div>
    </div></div>
    <ytmus-storefront-player><div class="start ytmus-storefront-player">Play</div>
      <div class="middle ytmus-storefront-player">Now playing</div><div class="end ytmus-storefront-player">Volume</div>
    </ytmus-storefront-player></ytmus-storefront-section>`,
    [extra],
  );
  await widths(
    page,
    ".scroll-container,.content,header,ytmus-search-page,#row-container,ytmus-storefront-player,ytcp-table-footer",
  );
  await page.getByRole("button", { name: "Play" }).first().tap();
  await page.getByRole("button", { name: "License" }).last().tap();
});

test("channel customization keeps both tabs clear of secondary buttons and fixed previews", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-channel-editing-section>
    <ytcp-sticky-header><ytcp-primary-action-bar scrollable>
      <div class="wrapper ytcp-primary-action-bar">
        <div class="primary ytcp-primary-action-bar"><button style="width:130px">Profile</button>
          <button id="home" style="width:120px;height:48px">Home tab</button></div>
        <div slot="secondary" class="ytcp-channel-editing-section">
          <button id="view-channel-button" style="width:144px;height:36px">View channel</button>
          <button id="discard-changes-button" style="width:102px">Cancel</button>
          <button id="publish-button" style="width:82px">Publish</button>
        </div>
      </div>
    </ytcp-primary-action-bar></ytcp-sticky-header>
    <ytcp-channel-editing-profile-tab class="tab-content ytcp-channel-editing-section">
      <div class="main-sections ytcp-channel-editing-profile-tab">
        <div class="section ytcp-channel-editing-profile-tab"><ytcp-banner-upload class="ytcpBannerUploadHost">
          <div class="ytcpBannerUploadContent"><div class="ytcpBannerUploadPreview">
            <ytcp-banner-preview class="ytcpBannerPreviewHost" style="display:block">Image</ytcp-banner-preview>
          </div><div class="ytcpBannerUploadInstructions">Instructions</div></div></ytcp-banner-upload></div>
        <ytcp-video-watermark-upload><div class="content ytcp-video-watermark-upload">
          <div class="preview ytcp-video-watermark-upload"></div>
          <div class="instructions ytcp-video-watermark-upload">Display time</div></div>
        </ytcp-video-watermark-upload>
      </div>
    </ytcp-channel-editing-profile-tab>
  </ytcp-channel-editing-section>`,
    [extra],
  );
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 720 });
    await fit(
      page,
      "body,ytcp-channel-editing-section,.wrapper,.main-sections,.ytcpBannerUploadContent,.content",
    );
    const home = await page.locator("#home").boundingBox();
    expect(
      (await page.locator("#view-channel-button").boundingBox())!.y,
    ).toBeGreaterThanOrEqual(home!.y + home!.height);
    await page.locator("#home").tap();
  }
});

test("detection page drops script-written minimum width and keeps both tabs and actions in bounds", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcr-management-page style="display:block;min-width:936px">
    <div id="left-fixed-width-sticky-header" class="ytcr-management-page" style="width:936px">
      <ytcp-primary-action-bar><button>Copyright</button><button>Likeness</button></ytcp-primary-action-bar>
    </div>
    <ytcr-management-section style="display:block;min-width:936px">
      <div id="chips" class="chips-header ytcr-management-section" style="width:936px">
        <ytcp-static-chip-bar style="width:177px">History</ytcp-static-chip-bar>
        <span class="right-button-wrapper ytcr-management-section"><button style="width:172px">Request</button></span>
      </div>
      <ytcr-history-table style="display:block"><div class="content-message ytcr-history-table" style="width:456px">
        <div class="message-small-text ytcr-history-table">Empty</div>
      </div></ytcr-history-table>
    </ytcr-management-section>
  </ytcr-management-page>`,
    ["cms", "channel_copyright"],
  );
  await widths(
    page,
    "ytcr-management-page,#chips,#left-fixed-width-sticky-header,ytcr-history-table",
  );
  await page.getByRole("button", { name: "Likeness" }).tap();
});

test("subtitle rows retain labels, first tap reveals actions without activating them", async ({
  page,
}) => {
  await studio(
    page,
    `<ytgn-channel-translations-list>
    <ytcp-table-header><div class="tablecell-video cell-header">Video</div>
      <div class="tablecell-languages cell-header">Languages</div></ytcp-table-header>
    <ytgn-video-row style="display:block"><div class="ytgn-video-row" id="row-container">
      <div class="cell-body tablecell-video floating-column" style="min-width:384px">Video link</div>
      <div class="cell-body tablecell-languages" style="min-width:106px">2</div>
    </div></ytgn-video-row>
  </ytgn-channel-translations-list>
  <ytgn-video-translations-list>
    <ytcp-table-header><div class="tablecell-language cell-header">Language</div>
      <div class="tablecell-captions cell-header">Subtitles</div></ytcp-table-header>
    <ytgn-video-translation-row><div class="ytgn-video-translation-row" id="row-container">
      <div class="cell-body tablecell-language">Japanese</div>
      <div class="cell-body tablecell-captions"><ytgn-video-translation-cell-captions>
        <div class="captions-hover-cell-container">
          <ytgn-video-translation-hover-cell><div id="cell-container" style="height:44px">–</div></ytgn-video-translation-hover-cell>
        </div>
      </ytgn-video-translation-cell-captions></div>
    </div></ytgn-video-translation-row>
  </ytgn-video-translations-list>`,
    [extra],
  );
  await widths(
    page,
    "ytgn-channel-translations-list,ytgn-video-translations-list,#row-container",
  );
  await expect(page.locator(".cell-body.tablecell-languages")).toHaveAttribute(
    "data-ysm-label",
    "Languages",
  );
  await expect(page.locator(".cell-body.tablecell-captions")).toHaveAttribute(
    "data-ysm-label",
    "Subtitles",
  );
  const cell = page.locator("ytgn-video-translation-hover-cell");
  const field = await page
    .locator("ytgn-video-translation-cell-captions")
    .boundingBox();
  expect((await cell.boundingBox())!.width).toBeCloseTo(field!.width, 0);
  await cell.evaluate((el) => {
    el.addEventListener(
      "mouseover",
      () => {
        const button = document.createElement("button");
        button.textContent = "Edit";
        button.style.cssText = "width:100%;height:44px";
        button.onclick = () => el.setAttribute("activated", "");
        el.replaceChildren(button);
      },
      { once: true },
    );
  });
  await cell.tap({ position: { x: field!.width - 8, y: 20 } });
  await expect(cell.getByRole("button")).toBeVisible();
  await expect(cell).not.toHaveAttribute("activated", "");
  await cell.getByRole("button").tap();
  await expect(cell).toHaveAttribute("activated", "");
});

test("captions modal opens with editing controls, preview and timeline reachable", async ({
  page,
}) => {
  await studio(
    page,
    `<ytve-captions-editor-modal><ytcp-dialog id="dialog" class="ytve-captions-editor-modal">
    <tp-yt-paper-dialog class="ytcp-dialog" id="dialog"
      style="display:flex;flex-direction:column;position:fixed;inset:0;min-width:960px">
      <div class="header ytcp-dialog"><div id="video-editor-captions-modal-header">Subtitles</div>
        <section id="secondary-header"><button>Save draft</button><button>Close</button></section>
      </div>
      <div class="content ytcp-dialog" style="display:flex;flex-direction:column">
        <div id="content" class="ytve-captions-editor-modal">
          <ytve-editor is-split>
            <div id="panels" class="ytve-editor">
              <div id="panel-container" class="ytve-editor">
                <ytve-captions-editor-options-panel class="ytve-editor">
                  <ytve-captions-editor-caption-segment-line>
                    <div class="segment ytve-captions-editor-caption-segment-line">
                      <textarea class="segment-text ytve-captions-editor-caption-segment-line"></textarea>
                      <div class="segment-timings-container ytve-captions-editor-caption-segment-line">
                        <button>00:00:01</button><button>00:00:03</button>
                      </div>
                    </div>
                  </ytve-captions-editor-caption-segment-line>
                </ytve-captions-editor-options-panel>
              </div>
              <ytve-preview-panel id="preview-panel" class="ytve-editor">Preview</ytve-preview-panel>
            </div>
            <div id="timeline-section" class="ytve-editor">
              <ytve-toolbar class="ytve-editor">Controls</ytve-toolbar>
              <ytve-timeline style="height:80px">Timeline</ytve-timeline>
            </div>
          </ytve-editor>
          <div id="scrollbar" class="ytve-captions-editor-modal">Scrollbar</div>
        </div>
      </div>
    </tp-yt-paper-dialog></ytcp-dialog></ytve-captions-editor-modal>`,
    ["dialogs"],
  );
  await expect(page.locator(".ysm-options")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await page.locator("textarea").fill("字幕の編集");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await fit(
      page,
      "body,ytve-editor,#panels,#panel-container,#timeline-section",
    );
    for (const selector of ["textarea", "#preview-panel", "#timeline-section"])
      await expect(page.locator(selector)).toBeInViewport();
  }
  await page.locator(".ysm-options").tap();
  await expect(page.locator("textarea")).toBeHidden();
  await page.locator(".ysm-options").tap();
  await expect(page.locator("textarea")).toHaveValue("字幕の編集");
});

test("video claims, empty clips, thumbnail choices and advanced metadata fit", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcr-video-home-page class="ytcrVideoHomePageHost">
    <ytcr-video-home-section class="ytcrVideoHomePageHomeSection">
      <div class="summary-section ytcr-video-home-section">
        <ytcr-impact-summary class="ytcr-video-home-section">Summary</ytcr-impact-summary>
        <div class="thumbnail-section ytcr-video-home-section">Preview</div>
      </div>
      <ytcr-video-content-list-row>
        <div class="table-cell content-title ytcr-video-content-list-row">Title</div>
        <div class="table-cell content-impact ytcr-video-content-list-row">Impact</div>
      </ytcr-video-content-list-row>
    </ytcr-video-home-section>
  </ytcr-video-home-page>
  <ytcp-clip-section><ytcp-video-section-content style="display:block;min-width:1014px">
    <div class="content-message">Empty</div>
  </ytcp-video-section-content></ytcp-clip-section>
  <div class="ytcpVideoThumbnailEditorEditors">
    ${'<button style="width:153px;height:84px">Thumbnail</button>'.repeat(3)}
  </div>
  <ytcp-video-metadata-editor-advanced>
    <div id="recording-date-location"><div class="compact-row ytcp-video-metadata-editor-advanced" style="display:flex">
      <div class="col"><input aria-label="Date"></div>
      <ytcp-form-location class="col"><input aria-label="Location"></ytcp-form-location>
    </div></div>
  </ytcp-video-metadata-editor-advanced>`,
    [extra, "dialogs", "video_list"],
  );
  await widths(
    page,
    "ytcr-video-home-page,ytcr-video-home-section,ytcp-video-section-content,.ytcpVideoThumbnailEditorEditors,#recording-date-location",
  );
});

test("short navigation drawer scrolls the last menu item clear of settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await studio(
    page,
    `<ytcp-navigation-drawer id="nav-drawer" layout="channel"
      style="--navigation-drawer-expanded-width:248px;--thumbnail-wrapper-expanded-height:208px;height:516px">
    <nav id="left-nav" class="ytcp-navigation-drawer" style="height:516px;display:flex;flex-direction:column">
      <div class="thumbnail-wrapper ytcp-navigation-drawer">Channel</div>
      <ytcp-animatable class="top-section ytcp-navigation-drawer">
        <ul id="main-menu" class="ytcp-navigation-drawer" style="margin:0;padding:0">
          ${Array.from({ length: 9 }, (_, i) => '<li><a style="display:block;height:40px" href="#item-' + i + '">Menu ' + i + "</a></li>").join("")}
        </ul>
      </ytcp-animatable>
      <div id="bottom-section" class="ytcp-navigation-drawer" style="height:97px"><button>Settings</button></div>
    </nav>
  </ytcp-navigation-drawer>`,
  );
  const link = page.getByText("Menu 8");
  await link.tap();
  await expect(page).toHaveURL(/#item-8$/);
  const bottom = await page.locator("#bottom-section").boundingBox();
  const lastLink = await link.boundingBox();
  expect(bottom!.y).toBeGreaterThanOrEqual(lastLink!.y + lastLink!.height);
  await page.getByRole("button", { name: "Settings" }).tap();
});

test("empty storefront, hidden welcome and new Insights hub stay within the main pane", async ({
  page,
}) => {
  await studio(
    page,
    `<main style="width:100%">
    <ytmus-empty-section>
      <div class="title ytmus-empty-section">Empty</div><div class="subtitle ytmus-empty-section" style="width:340px">Tracks</div>
    </ytmus-empty-section>
    <ytve-app class="ready" style="height:400px">
      <ytve-warm-welcome class="ytve-app" style="visibility:hidden">
        <ytcp-promo-page style="display:block;min-width:512px">Start</ytcp-promo-page>
      </ytve-warm-welcome>
    </ytve-app>
    <ytcp-browse-page class="ytcpBrowsePageAnalyticsHub ytcpBrowsePageHost" style="display:block">
      <div class="ytcpBrowsePageHubTabBarContainer"><div style="width:344px">Overview Reach Engagement Audience</div></div>
      <div class="ytcpItemSectionRendererContents">
        <yt-linear-layout-view-model>
          <div class="ytLinearLayoutContainer" style="display:flex">
            <div style="width:72px">Title</div><div style="width:306px">Tools</div>
          </div>
        </yt-linear-layout-view-model>
      </div>
    </ytcp-browse-page>
  </main>`,
    [extra, "video_editor"],
  );
  await widths(
    page,
    "main,ytmus-empty-section,ytve-app,ytcp-browse-page,.ytLinearLayoutContainer",
  );
});
