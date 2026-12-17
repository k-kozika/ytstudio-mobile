import { expect, test } from "@playwright/test";
import { extra, fit, studio } from "./fixture";

test("editor keeps preview and timeline visible, toggles controls and primes native touch", async ({
  page,
}) => {
  await studio(
    page,
    `<ytve-app style="opacity:1">
    <ytve-control-bar class="ytve-app"><div id="control-bar-container" class="ytve-control-bar">Save</div></ytve-control-bar>
    <ytve-editor is-split resizable class="ytve-app">
      <div id="panels" class="ytve-editor">
        <div id="panel-container" class="ytve-editor"><ytve-captions-editor-options-panel class="ytve-editor">
          <ytve-captions-editor-caption-segment-line><textarea class="segment-text">Caption</textarea></ytve-captions-editor-caption-segment-line>
        </ytve-captions-editor-options-panel></div>
        <ytve-preview-panel id="preview-panel" class="ytve-editor">
          <ytve-endscreen-editor-preview-overlay></ytve-endscreen-editor-preview-overlay>
          <ytve-blur-editor-preview-overlay></ytve-blur-editor-preview-overlay>
        </ytve-preview-panel>
      </div>
      <div id="space-divider" class="ytve-editor"></div>
      <div id="timeline-section" class="ytve-editor">
        <ytve-toolbar class="ytve-editor"><div id="left-controls" style="width:480px">Time</div></ytve-toolbar>
        <ytve-timeline class="ytve-editor">
          <div id="scroll-area" class="ytve-timeline"><div id="plugin-timeline-surface" class="ytve-timeline" style="height:96px"></div></div><ytve-timeline-markers class="ytve-timeline">Markers</ytve-timeline-markers>
        </ytve-timeline>
      </div>
      <ytve-keyboard-shortcuts></ytve-keyboard-shortcuts>
    </ytve-editor>
  </ytve-app>`,
    ["dialogs", "video_editor"],
  );
  const options = page.locator(".ysm-options");
  const markers = page.locator("ytve-timeline-markers");
  await expect(options).toBeVisible();
  await expect(page.locator("textarea")).toBeHidden();
  for (const selector of [
    "ytve-endscreen-editor-preview-overlay",
    "ytve-blur-editor-preview-overlay",
    "ytve-timeline-markers",
  ])
    await expect(page.locator(selector)).toHaveCSS("touch-action", "none");
  for (const width of [320, 390, 820]) {
    await page.setViewportSize({ width, height: width < 375 ? 568 : 900 });
    await expect(page.locator("#preview-panel")).toBeInViewport({
      ratio: 0.99,
    });
    await expect(markers).toBeInViewport({ ratio: 0.99 });
    expect((await markers.boundingBox())!.width).toBe(width - 135);
    await fit(page, "body,ytve-app,ytve-editor,#panels,#timeline-section");
  }
  await options.tap();
  await expect(page.locator("textarea")).toBeVisible();
  await expect(page.locator("#preview-panel")).toBeInViewport({ ratio: 0.99 });
  await expect(markers).toBeInViewport({ ratio: 0.99 });
  await options.tap();
  await markers.evaluate((el) => {
    el.addEventListener("mousemove", () => el.setAttribute("data-move", "yes"));
    el.addEventListener("touchstart", () =>
      el.setAttribute("data-ready", String(el.hasAttribute("data-move"))),
    );
    document.body.addEventListener("keydown", (event) =>
      el.setAttribute("data-key", event.key),
    );
  });
  await markers.tap();
  await expect(markers).toHaveAttribute("data-ready", "true");
  await page.getByLabel("少し進める").tap();
  await expect(markers).toHaveAttribute("data-key", ".");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(options).toBeHidden();
  await expect(page.locator("textarea")).toBeVisible();
  await fit(page, "body,ytve-editor");
  await page.setViewportSize({ width: 1366, height: 1024 });
  await expect(markers).toHaveCSS("touch-action", "none");
});

test("analytics touch, sidebar reopening and isolated horizontal scrolling", async ({
  page,
}) => {
  await studio(
    page,
    `<yta-screen style="display:block">
    <div class="with-side-bar" style="display:flex">
      <div class="half-column"><yta-line-chart-base>
        <svg width="220" height="80"><rect id="chart" width="220" height="80" /></svg>
      </yta-line-chart-base></div>
      <div id="right-side-bar">Realtime</div>
    </div></yta-screen>
    <yta-explore-page>
      <button id="collapse-expand-icon" onclick="document.getElementById('sidebar-container').toggleAttribute('hide-sidebar')">Sidebar</button>
      <div id="page-container" class="yta-explore-page">
        <div id="sidebar-container" class="yta-explore-page">Filter</div>
        <div id="page-inner-container" class="yta-explore-page">
          <yta-explore-table><div class="table" style="display:flex">
            <div class="dimension-column">Video</div>${'<div class="metric-column">metric</div>'.repeat(8)}
          </div></yta-explore-table>
        </div>
      </div>
    </yta-explore-page>`,
    [extra],
  );
  await expect(page.locator("#sidebar-container")).toHaveAttribute(
    "hide-sidebar",
    "",
  );
  await expect(page.locator(".with-side-bar")).toHaveCSS(
    "flex-direction",
    "column",
  );
  await page
    .locator("#chart")
    .evaluate((el) =>
      el.addEventListener("mousemove", () =>
        el.setAttribute("data-point", "yes"),
      ),
    );
  await page.locator("#chart").tap();
  await expect(page.locator("#chart")).toHaveAttribute("data-point", "yes");
  const table = page.locator("yta-explore-table");
  await expect
    .poll(() =>
      table.evaluate((el) => {
        el.scrollLeft = 80;
        return el.scrollLeft;
      }),
    )
    .toBeGreaterThan(0);
  await fit(page, "body,yta-explore-page,#page-container");
  await page.locator("#collapse-expand-icon").tap();
  await expect(page.locator("#sidebar-container")).toBeVisible();
  await page.setViewportSize({ width: 820, height: 900 });
  await expect(page.locator("#sidebar-container")).toBeVisible();
});

for (const [lang, label] of [
  ["ja-JP", "プレビューと公開設定"],
  ["fr", "Preview & visibility"],
]) {
  test(`preview toggle uses Studio language or English fallback for ${lang}`, async ({
    page,
  }) => {
    await studio(
      page,
      "<ytcp-video-metadata-editor-sidepanel></ytcp-video-metadata-editor-sidepanel>",
      [],
      lang,
    );
    await expect(
      page.getByRole("button", { name: label, exact: true }),
    ).toBeVisible();
  });
}

test("live chat follows Studio visibility below the preview without an extra button", async ({
  page,
}) => {
  await studio(
    page,
    `<ytls-live-dashboard-page-renderer style="height:100dvh">
      <div id="main-section" class="ytls-live-dashboard-page-renderer">
        <ytls-live-control-room-renderer><div class="ytls-live-control-room-renderer" id="preview-container">Preview</div></ytls-live-control-room-renderer>
      </div>
      <div class="ytls-live-dashboard-page-renderer" id="chat"></div>
    </ytls-live-dashboard-page-renderer>`,
    [extra],
  );
  const main = page.locator("#main-section");
  const chat = page.locator("#chat");
  await expect(main).toHaveCSS("height", "844px");
  await chat.evaluate((el) => {
    el.innerHTML = `<ytls-live-chat-container-renderer class="ytls-live-dashboard-page-renderer">
      <tp-yt-iron-collapse id="chat-container" class="ytls-live-chat-container-renderer" style="display:block">
        <ytcp-live-chat-frame class="ytls-live-chat-container-renderer" style="display:block"><input></ytcp-live-chat-frame>
      </tp-yt-iron-collapse>
    </ytls-live-chat-container-renderer>`;
  });
  await page
    .locator("ytls-live-chat-container-renderer")
    .evaluate((el) => el.setAttribute("show-live-chat", ""));
  await expect(page.locator(".ysm-toggle")).toHaveCount(0);
  await expect(chat).toBeInViewport({ ratio: 0.99 });
  await expect(main).toBeInViewport({ ratio: 0.99 });
  const box = await page.locator("#preview-container").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
  expect((await chat.boundingBox())!.y).toBeGreaterThanOrEqual(
    box!.y + box!.height,
  );
  await page.locator("input").fill("draft");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator("input").tap();
  await expect(page.locator("input")).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await chat.evaluate((el) => (el.hidden = true));
  await expect(chat).toBeHidden();
  await expect(main).toHaveCSS("height", "844px");
  await chat.evaluate((el) => (el.hidden = false));
  await expect(page.locator("input")).toHaveValue("draft");
  await fit(
    page,
    "body,ytls-live-dashboard-page-renderer,#chat,ytls-live-chat-container-renderer",
  );
});

test("coarse pointer supports crop and reorder, mouse stays native", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await studio(
    page,
    `<ytcp-banner-editor><canvas width="200" height="120"></canvas></ytcp-banner-editor>
    <ytcp-shelves-section style="display:block">
      <div id="first" draggable="true"><div class="drag-handle">Move</div></div>
      <div id="second" draggable="true" style="height:56px">Second</div>
    </ytcp-shelves-section>`,
  );
  const events = await page.evaluate(() => {
    const seen: string[] = [];
    for (const name of [
      "mousedown",
      "mousemove",
      "mouseup",
      "dragstart",
      "dragover",
      "drop",
      "dragend",
    ])
      document.addEventListener(name, (e) => {
        seen.push(e.type);
        if (name === "dragover") e.preventDefault();
      });
    const dispatch = (el: Element, type: string, y: number, ptr = "touch") =>
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 3,
          isPrimary: true,
          pointerType: ptr,
          clientX: 24,
          clientY: y,
        }),
      );
    const canvas = document.querySelector("canvas")!;
    dispatch(canvas, "pointerdown", 5, "mouse");
    dispatch(canvas, "pointerdown", 5);
    dispatch(canvas, "pointermove", 25);
    dispatch(canvas, "pointercancel", 25);
    const handle = document.querySelector(".drag-handle")!;
    const y = document.querySelector("#second")!.getBoundingClientRect().y + 10;
    dispatch(handle, "pointerdown", y - 25);
    dispatch(handle, "pointermove", y);
    dispatch(handle, "pointerup", y);
    return seen;
  });
  expect(events).toEqual([
    "mousedown",
    "mousemove",
    "mouseup",
    "mousedown",
    "dragstart",
    "dragover",
    "drop",
    "dragend",
    "mouseup",
  ]);
});

test("channel customization, translations, monetization, music and comments fit small screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 708 });
  await studio(
    page,
    `
    <ytcp-channel-editing-sections-tab>
      <div class="container ytcp-channel-editing-sections-tab">
        <ytcp-spotlight-section class="section ytcp-channel-editing-sections-tab">Video</ytcp-spotlight-section>
        <ytcp-shelves-section class="section ytcp-channel-editing-sections-tab">Sections</ytcp-shelves-section>
      </div>
    </ytcp-channel-editing-sections-tab>
    <ytgn-metadata-editor><div id="metadata-editor-wrapper" class="ytgn-metadata-editor">Language</div></ytgn-metadata-editor>
    <ytmonet-overview><div id="overview-main-container" class="ytmonet-overview">
      <div class="start-earning-journey-container ytmonet-overview">Revenue</div>
    </div></ytmonet-overview>
    <ytpp-signup-overview><div class="prepartner-container ytpp-signup-overview">Eligibility</div></ytpp-signup-overview>
    <ytmus-page style="min-width:920px">
      <ytmus-library-table><div class="table ytmus-library-table"><div style="width:900px">Music</div></div></ytmus-library-table>
      <ytmus-player class="ytmus-page" style="min-width:920px">
        <div class="track-info ytmus-player">Track</div>
        <div class="actions ytmus-player">Play</div>
        <div class="progress-bar ytmus-player">0:00</div>
        <div class="volume-control ytmus-player">Volume</div>
      </ytmus-player>
    </ytmus-page>
    <ytcp-comment>
      <div id="comment-row" class="ytcp-comment"><div id="body" class="ytcp-comment">
        <div id="content" class="ytcp-comment">${"longURL".repeat(12)}</div>
      </div></div>
    </ytcp-comment>`,
    [extra],
  );
  await fit(
    page,
    "body,.container,#overview-main-container,ytmus-page,ytmus-player,#comment-row",
  );
  const player = await page.locator("ytmus-player").boundingBox();
  expect(player!.width).toBeLessThanOrEqual(320);
  await expect(page.locator("#comment-row")).toHaveCSS(
    "flex-direction",
    "column",
  );
});

test("dialogs respect short screens, visual keyboard, zoom and small confirmations", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-dialog>
    <tp-yt-paper-dialog class="ytcpDialogYtcpDialogDialog" id="confirm"
      style="display:block;position:relative;min-width:180px;max-width:224px">Confirm</tp-yt-paper-dialog>
    </ytcp-dialog><ytcp-uploads-dialog>
      <tp-yt-paper-dialog class="ytcp-uploads-dialog" id="upload"
        style="width:960px;min-width:640px;min-height:600px;display:block;position:relative">
        <div id="scrollable-content" class="ytcp-uploads-dialog"><input></div>
      </tp-yt-paper-dialog>
    </ytcp-uploads-dialog>`,
    ["dialogs"],
  );
  await expect(page.locator("#confirm")).toHaveCSS("width", "224px");
  await expect(page.locator("#upload")).toHaveCSS("width", "390px");
  await page.locator("input").focus();
  await page.evaluate(() => {
    Object.defineProperties(visualViewport!, {
      height: { value: 320, configurable: true },
      offsetTop: { value: 24, configurable: true },
      scale: { value: 1, configurable: true },
    });
    visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator("html")).toHaveCSS("--ysm-top", "24px");
  await expect(page.locator("#upload")).toHaveCSS("height", "320px");
  await page.evaluate(async () => {
    Object.defineProperties(visualViewport!, {
      scale: { value: 2 },
      height: { value: 160 },
    });
    visualViewport!.dispatchEvent(new Event("resize"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  await expect(page.locator("html")).toHaveCSS("--ysm-height", "320px");
});

test("live navigation frees the rail when collapsed and keeps controls reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await studio(
    page,
    `<ytls-core-app>
    <div id="content" class="ytls-core-app">
      <div id="header-container" class="ytls-core-app">
        <ytls-header><header class="ytls-header">
          <div class="left-section ytls-header"><button id="collapse-expand-icon"
            onclick="document.querySelector('ytls-navigation').toggleAttribute('collapsed-nav')">Menu</button>
            <ytcp-home-button>Studio</ytcp-home-button></div>
          <div class="center-section ytls-header">Status</div>
          <div class="right-section ytls-header"><div class="action-buttons ytls-header"><div style="width:480px">Actions</div></div></div>
        </header></ytls-header>
      </div>
      <div id="body-container" class="ytls-core-app">
        <ytls-navigation collapsed-nav><nav style="width:226px">Menu items</nav></ytls-navigation>
        <div id="page-container" class="ytls-core-app">Stream</div>
      </div>
    </div></ytls-core-app>`,
    [extra],
  );
  await fit(page, "body,ytls-core-app,#content,header");
  await expect(page.locator("ytls-navigation")).toBeHidden();
  await expect(page.locator("#page-container")).toHaveCSS("width", "320px");
  await page.locator("#collapse-expand-icon").tap();
  await expect(page.locator("ytls-navigation")).toBeVisible();
  await expect(page.locator("#page-container")).toHaveCSS("width", "320px");
});
