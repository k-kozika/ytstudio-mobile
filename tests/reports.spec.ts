import { expect, test, type Page } from "@playwright/test";
import { extra, fit, studio } from "./fixture";

const sidebar = `<yta-explore-sidebar id="sidebar"><div>
  <ytcp-button class="add-comparison-button"><button>Add</button></ytcp-button>
  <ytcp-button class="remove-comparison-button" style="display:none"><button>Remove</button></ytcp-button>
  <div id="secondary" style="display:none">
    <yta-time-picker><button id="picker-trigger">Second</button></yta-time-picker>
  </div>
  <yta-time-picker><button id="picker-trigger"><span class="dropdown-trigger-text">過去 28 日間</span></button></yta-time-picker>
  <yta-explore-column-picker-dropdown id="metric-picker"><button id="column-picker-trigger">Metric</button></yta-explore-column-picker-dropdown>
  <div class="column-picker yta-explore-sidebar"><yta-explore-filter-bar id="main-filter-bar">
    <input id="text-input" aria-label="Search filters">
  </yta-explore-filter-bar></div>
</div></yta-explore-sidebar>`;

async function report(page: Page, extraMarkup = "") {
  await studio(
    page,
    `<yta-explore-page style="height:100vh">
    <header class="yta-explore-page">
      <button id="collapse-expand-icon" onclick="document.getElementById('sidebar-container').toggleAttribute('hide-sidebar')">Menu</button>
      <h2 class="explore-page-title">詳細モード</h2><div class="top-navigation">Report</div>
      <div id="icon-buttons-right">Close</div>
    </header>
    <div id="page-container" class="yta-explore-page">
      <div class="yta-explore-page" id="sidebar-container">${sidebar}</div>
      <div id="page-inner-container" class="yta-explore-page">Graph</div>
    </div>
  </yta-explore-page><output></output>${extraMarkup}`,
    [extra],
  );
  await expect(page.getByRole("group", { name: "分析条件" })).toBeVisible();
  await page.locator("#sidebar-container").evaluate((panel) => {
    panel.addEventListener("click", (e) => {
      const button = (e.target as Element).closest("button");
      if (button)
        document.querySelector("output")!.textContent +=
          button.textContent + "/";
    });
  });
}

test("English report controls preserve Studio dates and update filter counts", async ({
  page,
}) => {
  await studio(
    page,
    `<yta-explore-page style="height:100vh">
    <button id="collapse-expand-icon">Menu</button>
    <div id="page-container" class="yta-explore-page">
      <div id="sidebar-container" class="yta-explore-page" hide-sidebar>
        ${sidebar.replace("過去 28 日間", "Last 28 days")}
      </div>
    </div>
  </yta-explore-page>`,
    [extra],
    "en-US",
  );
  const bar = page.getByRole("group", { name: "Report controls" });
  await expect(
    bar.getByRole("button", { name: "Period Last 28 days" }),
  ).toHaveText("Last 28 days");
  await expect(bar.locator("button")).toHaveText([
    "Last 28 days",
    "Metrics",
    "Filters",
    "Compare",
  ]);
  await page.locator("#main-filter-bar").evaluate((el) => {
    el.insertAdjacentHTML(
      "afterbegin",
      '<ytcp-chip id="chip-0">Video</ytcp-chip><ytcp-chip id="chip-1">Live</ytcp-chip>',
    );
  });
  await expect(bar.getByRole("button", { name: "Filters 2" })).toHaveText(
    "Filters 2",
  );
  await expect(page.locator(".ysm-report-dismiss")).toHaveAttribute(
    "aria-label",
    "Close report controls",
  );
});

test("advanced mode shortcuts invoke live controls once and survive a report change", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await report(page);
  const buttons = page.locator(".ysm-report-controls button");
  const panel = page.locator("#sidebar-container");
  await expect(buttons).toHaveCount(4);
  await fit(page, "body,header,.ysm-report-controls");
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "期間 過去 28 日間" }).tap();
  await page.getByRole("button", { name: "指標" }).tap();
  await page.getByRole("button", { name: "比較" }).tap();
  await expect(page.locator("output")).toHaveText("過去 28 日間/Metric/Add/");
  await expect(panel).toBeHidden();
  await panel.evaluate((el) => {
    el.querySelector(".dropdown-trigger-text")!.textContent = "過去 7 日間";
    const old = el.querySelector("#metric-picker")!;
    old.innerHTML = '<button id="column-picker-trigger">New</button>';
  });
  await expect(buttons.first()).toHaveText("過去 7 日間");
  await page.getByRole("button", { name: "指標" }).click();
  await expect(page.locator("output")).toHaveText(
    "過去 28 日間/Metric/Add/New/",
  );
  await panel.evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await expect(page.locator(".ysm-report-controls")).toHaveCount(1);
  await page.getByRole("button", { name: "フィルタ" }).tap();
  await expect(page.getByLabel("Search filters")).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator(".ysm-report-controls")).toBeHidden();
  await expect(page.locator(".ysm-report-dismiss")).toBeHidden();
});

test("advanced shortcuts survive Polymer suppressing clicks forwarded just after touchend", async ({
  page,
}) => {
  await report(page);
  await page.evaluate(() => {
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target as Element;
        if (target.closest("#sidebar-container,#collapse-expand-icon")) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true,
    );
    document.addEventListener("tap", (event) => {
      const target = event.target as Element;
      if (target.id === "collapse-expand-icon")
        document
          .querySelector("#sidebar-container")!
          .toggleAttribute("hide-sidebar");
      else
        document.querySelector("output")!.textContent +=
          target.textContent + "/";
    });
  });
  await page.getByRole("button", { name: "期間 過去 28 日間" }).tap();
  await page.getByRole("button", { name: "指標" }).tap();
  await page.getByRole("button", { name: "比較" }).tap();
  await expect(page.locator("output")).toHaveText("過去 28 日間/Metric/Add/");
  await page.getByRole("button", { name: "フィルタ" }).tap();
  await expect(page.getByLabel("Search filters")).toBeFocused();
});

test("advanced comparison shows both periods and never removes the comparison on shortcut tap", async ({
  page,
}) => {
  await report(page);
  await page.locator("#sidebar-container").evaluate((el) => {
    el.querySelector<HTMLElement>(".add-comparison-button")!.style.display =
      "none";
    el.querySelector<HTMLElement>(".remove-comparison-button")!.style.display =
      "";
    el.querySelector<HTMLElement>("#secondary")!.style.display = "";
    el.querySelector("#main-filter-bar")!.insertAdjacentHTML(
      "afterbegin",
      '<ytcp-chip id="chip-0">Video</ytcp-chip>',
    );
  });
  await page.getByRole("button", { name: "期間", exact: true }).tap();
  await expect(page.getByText("Second")).toBeVisible();
  await expect(
    page.locator("#sidebar-container #picker-trigger").last(),
  ).toBeVisible();
  await page.getByRole("button", { name: "比較中" }).tap();
  await expect(page.getByText("Remove")).toBeVisible();
  await expect(page.locator("output")).toBeEmpty();
  await page.getByRole("button", { name: "比較中" }).tap();
  await expect(page.locator("#sidebar-container")).toBeHidden();
  const filters = page.getByRole("button", { name: "フィルタ 1" });
  await filters.tap();
  await expect(page.getByText("Video")).toBeInViewport();
  await expect(page.getByLabel("Search filters")).not.toBeFocused();
  await page
    .locator(".ysm-report-dismiss")
    .tap({ position: { x: 366, y: 55 } });
  await expect(page.locator("#sidebar-container")).toBeHidden();
});

test("advanced filter suggestions stay on the free side of the active input", async ({
  page,
}) => {
  await report(
    page,
    `<ytcp-text-menu class="ytcp-filter-bar">
    <tp-yt-paper-dialog id="dialog" class="ytcp-text-menu" style="display:flex;position:fixed;left:230px;top:110px;width:520px;height:780px;z-index:11">
      <div class="content ytcp-text-menu"><div style="height:1000px">Filter options</div></div>
    </tp-yt-paper-dialog></ytcp-text-menu>`,
  );
  await page
    .locator("ytcp-text-menu")
    .evaluate((el) => el.setAttribute("hidden", ""));
  await page.getByRole("button", { name: "フィルタ" }).tap();
  const field = page.getByLabel("Search filters");
  await expect(field).toBeFocused();
  await page
    .locator("ytcp-text-menu")
    .evaluate((el) => el.removeAttribute("hidden"));
  const menu = page.locator("ytcp-text-menu #dialog");
  await expect(menu).toBeInViewport({ ratio: 0.99 });
  const first = (await field.boundingBox())!;
  expect((await menu.boundingBox())!.y).toBeGreaterThanOrEqual(
    first.y + first.height,
  );
  await field.evaluate((el) => {
    el.blur();
    el.style.marginTop = "430px";
    el.focus();
  });
  const box = (await menu.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(
    (await field.boundingBox())!.y,
  );
});

test("comparison and metric dialogs stay above the backdrop with their footers reachable", async ({
  page,
}) => {
  await studio(
    page,
    `<div style="position:fixed;inset:0;z-index:2203"></div>
    <yta-explore-comparison-picker-dialog><ytcp-dialog scrollable>
      <tp-yt-paper-dialog id="dialog" class="ytcp-dialog"
         style="position:static;left:260px;top:600px;min-width:320px;max-width:200px;z-index:2204">
        <div class="header ytcp-dialog">Compare</div>
        <div class="content ytcp-dialog"><div slot="content" class="ytcp-dialog-slot-content yta-explore-comparison-picker-dialog">
          <div style="height:550px"></div><button id="custom">Custom comparison</button>
        </div></div>
        <div class="footer ytcp-dialog"><div slot="secondary-footer">
          <ytcp-button style="height:36px"><button id="add">Add</button></ytcp-button>
        </div></div>
      </tp-yt-paper-dialog>
    </ytcp-dialog></yta-explore-comparison-picker-dialog>`,
    [extra],
  );
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#dialog")).toBeInViewport({ ratio: 0.99 });
    expect((await page.locator("#dialog").boundingBox())!.width).toEqual(
      Math.min(480, width - 16),
    );
    await page.getByText("Custom comparison").tap();
    const add = page.getByText("Add", { exact: true });
    await expect(add).toBeInViewport({ ratio: 1 });
    await add.tap();
  }
});

test("adding a table metric keeps search and Apply stationary with one result and a short keyboard viewport", async ({
  page,
}) => {
  await studio(
    page,
    `<button id="add-metric-icon">Add metric</button>
    <div style="position:fixed;inset:0;z-index:2203"></div>
    <yta-explore-column-picker-dialog>
      <ytcp-dialog scrollable>
        <tp-yt-paper-dialog id="dialog" class="inline ytcp-dialog" role="dialog" aria-label="Metrics"
          style="position:fixed;left:179px;top:510px;max-width:210px;max-height:230px;z-index:2204">
          <div class="header ytcp-dialog"><div class="header-content ytcp-dialog">
            <h1 slot="primary-header" class="yta-explore-column-picker-dialog" id="header">Metrics</h1>
            <button slot="secondary-header" id="close-button">×</button>
          </div></div>
          <div class="content ytcp-dialog">
            <div id="content" slot="content" no-padding class="yta-explore-column-picker-dialog">
              <div id="search-bar" class="yta-explore-column-picker-dialog" style="height:40px"><input aria-label="Search"></div>
              <div id="results" style="height:2400px">Views</div>
            </div>
          </div>
          <div class="footer ytcp-dialog"><div slot="secondary-footer"><button id="apply-button">Apply</button></div></div>
        </tp-yt-paper-dialog>
      </ytcp-dialog>
    </yta-explore-column-picker-dialog>`,
    [extra],
  );
  const dialog = page.getByRole("dialog");
  const results = page.locator("#results");
  const search = page.getByLabel("Search");
  const apply = page.getByText("Apply");
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() => dialog.boundingBox())
      .toEqual(
        width < 640
          ? { x: 0, y: 0, width, height }
          : {
              x: (width - 520) / 2,
              y: Math.max(6, (height - 720) / 2),
              width: 520,
              height: Math.min(720, height - 12),
            },
      );
    await results.evaluate((el) => {
      el.style.height = "2400px";
    });
    const before = await apply.boundingBox();
    const top = (await search.boundingBox())!.y;
    await page.locator("#content").evaluate((el) => {
      el.scrollTop = 380;
    });
    expect((await search.boundingBox())!.y).toBeGreaterThanOrEqual(top - 8);
    await results.evaluate((el) => {
      el.style.height = "44px";
    });
    await expect(apply).toBeInViewport({ ratio: 1 });
    expect(await apply.boundingBox()).toEqual(before);
    expect((await search.boundingBox())!.y).toBe(top);
    await fit(page, "#dialog,#content,.footer");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    // Simulate the keyboard at the input to the viewport listener. A pending
    // resize frame would overwrite values assigned to the CSS variables.
    const viewport = window.visualViewport!;
    Object.defineProperties(viewport, {
      height: { configurable: true, value: 360 },
      offsetTop: { configurable: true, value: 80 },
    });
    viewport.dispatchEvent(new Event("resize"));
  });
  await expect
    .poll(() => dialog.boundingBox())
    .toEqual({ x: 0, y: 80, width: 390, height: 360 });
  expect((await apply.boundingBox())!.y + 44).toBeLessThanOrEqual(440);
  await page.evaluate(() => {
    Reflect.deleteProperty(window.visualViewport!, "height");
    Reflect.deleteProperty(window.visualViewport!, "offsetTop");
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(dialog).not.toHaveAttribute("aria-modal", "true");
});

test("legacy metric menu groups wrap in one scroll pane with a native dismiss button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await studio(
    page,
    `<yta-explore-mega-metric-menu>
    <tp-yt-paper-dialog id="dialog" role="dialog" class="yta-explore-mega-metric-menu" style="display:block;left:150px;top:180px">
      <div id="dialog-content" class="layout horizontal yta-explore-mega-metric-menu">
        ${["Views", "Watch time", "Subscribers"]
          .map(
            (title) => `<div class="column yta-explore-mega-metric-menu">
          <div class="metric-group yta-explore-mega-metric-menu" style="height:350px">
            <div class="metric-group-title yta-explore-mega-metric-menu">${title}</div>
          </div></div>`,
          )
          .join("")}
      </div>
    </tp-yt-paper-dialog></yta-explore-mega-metric-menu>`,
    [extra],
  );
  const close = page.getByRole("button", { name: "閉じる" });
  await expect(close).toHaveAttribute("dialog-dismiss", "");
  await expect(close).toBeInViewport();
  await page.getByText("Subscribers").scrollIntoViewIfNeeded();
  await expect(close).toBeInViewport();
  await fit(page, "#dialog,#dialog-content");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(close).toBeHidden();
});
