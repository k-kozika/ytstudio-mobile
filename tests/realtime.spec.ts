import { expect, test } from "@playwright/test";
import { extra, fit, studio } from "./fixture";

const subscribers = "yta-explore-subscribers";
const realtime = "yta-explore-latest-activity";
const viewports = [
  [320, 568],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1024, 768],
];

function report(name: string, body: string) {
  return `<${name} class="content yta-explore-app" style="height:100dvh">
    <yta-explore-page id="explore-page" class="${name}">
      <header class="yta-explore-page"><span>Report</span></header>
      <div class="yta-explore-page" id="page-container">
        <div class="yta-explore-page" id="page-inner-container">
          <div class="content-container yta-explore-page"><div class="scrollable yta-explore-page">
            <div slot="scrollable-content" class="layout vertical ${name}">${body}</div>
          </div></div>
        </div>
      </div>
    </yta-explore-page>
  </${name}>`;
}

test("live count handles long names, animated digits, collapse and period selection", async ({
  page,
}) => {
  const symbol = (
    digit: string,
  ) => `<span class="counter-symbol yta-smooth-counter">
    <span class="counter-symbol-spacer yta-smooth-counter" ${digit === "," ? "" : "is-digit"}>${digit}</span>
    <span class="counter-symbol-inner yta-smooth-counter">${digit}</span></span>`;
  await studio(
    page,
    report(
      subscribers,
      `
    <div id="header-rectangle" class="${subscribers}">
      <span id="updating-dot" class="${subscribers}">•</span>
      <span id="updating-live-label" class="${subscribers}">Updating live</span>
      <div id="logo-icon-container" class="${subscribers}">Logo</div>
      <div id="thumbnail-container" class="${subscribers}"></div>
      <div id="channel-title" class="${subscribers}">${"ExampleChannel".repeat(4)}</div>
    </div>
    <div id="main-area" class="${subscribers}">
      <div id="counter-area" class="small-counter-area ${subscribers}">
        <div id="counter" class="${subscribers}"><yta-smooth-counter>
          <div id="counter" class="counter yta-smooth-counter"><div>${[..."1,234,567,890"].map(symbol).join("")}</div></div>
        </yta-smooth-counter></div>
        <div id="subscribers-label" class="${subscribers}">Subscribers</div>
      </div>
      <div id="chart-area" class="${subscribers}"><div id="chart-narrow-area" class="${subscribers}">
        <div id="time-peeker-row" class="${subscribers}">
          <div id="labels" class="${subscribers}">Channel growth</div>
          <div id="expand-button-area" class="${subscribers}"><button class="expand-collapse-button ${subscribers}"
            onclick="document.getElementById('counter-area').classList.toggle('large-counter-area')">±</button></div>
          <yta-time-picker id="time-picker" class="${subscribers}"><button onclick="this.textContent='Last 7 days'">Last 28 days</button></yta-time-picker>
        </div>
        <yta-cumulative-subscribers-chart id="chart" class="${subscribers}">
          <div id="chart" class="yta-cumulative-subscribers-chart"></div>
        </yta-cumulative-subscribers-chart>
      </div></div>
    </div>`,
    ),
    [extra],
  );
  const chart = page.locator("yta-cumulative-subscribers-chart");
  const toggle = page.locator(".expand-collapse-button");
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await fit(
      page,
      "body,#main-area,#header-rectangle,#counter-area,#time-peeker-row,.scrollable",
    );
    const boxes = await page
      .locator(
        "#thumbnail-container,#channel-title,#counter-area,#time-peeker-row",
      )
      .evaluateAll((items) =>
        items.map((el) => ({
          top: el.getBoundingClientRect().top,
          bottom: el.getBoundingClientRect().bottom,
        })),
      );
    for (let i = 1; i < boxes.length; i++)
      expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
    await toggle.tap();
    await expect(chart).toBeHidden();
    await fit(page, "#counter-area");
    await toggle.tap();
    await expect(chart).toBeVisible();
  }
  await page.getByRole("button", { name: "Last 28 days" }).tap();
  await expect(page.getByText("Last 7 days")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("#main-area")).toHaveCSS("min-width", "800px");
});

test("realtime views keeps the native sort buttons and matching data columns with or without publish dates", async ({
  page,
}) => {
  const row = (header: boolean) => {
    const scope = header ? realtime : realtime + "-row";
    const value = (hour: boolean) => {
      const id = hour ? "hourly" : "minutely";
      return `<div class="data column ${scope}" ${header ? 'id="' + id + '-table-header"' : ""}>
        ${
          header
            ? '<button onclick="this.dataset.sorted=1">' +
              (hour ? "Last 48 hours" : "Last 60 minutes") +
              "</button>"
            : '<span>123,456,789</span><yta-tiny-chart class="' +
              scope +
              '"></yta-tiny-chart>'
        }
      </div>`;
    };
    return `<div ${header ? "" : 'id="row-container"'} class="${header ? "table-header" : ""} ${scope}">
      <div class="video column ${scope}">${header ? "Video" : "<yta-title-cell>Long video title on several lines</yta-title-cell>"}</div>
      <div class="publish-time column ${scope}">${header ? "<button>Publish time</button>" : "2026年12月17日"}</div>
      ${value(true)}${value(false)}<div class="sentinel ${scope}"></div></div>`;
  };
  await studio(
    page,
    report(
      realtime,
      `<div id="channel-charts" class="${realtime}">
    ${["48h", "60m"]
      .map(
        (title) => `<div class="chart-container ${realtime}">
      <div class="chart-header ${realtime}">${title}</div><yta-realtime-chart class="${realtime}"></yta-realtime-chart>
    </div>`,
      )
      .join("")}</div>
    <div id="table" class="${realtime}">${row(true)}
      <yta-explore-latest-activity-row>${row(false)}</yta-explore-latest-activity-row>
    </div>`,
    ),
    [extra],
  );
  for (const date of [true, false]) {
    if (!date)
      await page
        .locator(".publish-time")
        .evaluateAll((els) => els.forEach((el) => el.remove()));
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height });
      await fit(
        page,
        "body,.scrollable,#channel-charts,#table,#row-container,.table-header,.column",
      );
      const tracks = await page
        .locator(".data")
        .evaluateAll((items) =>
          items.map((el) => [
            el.getBoundingClientRect().x,
            el.getBoundingClientRect().width,
          ]),
        );
      expect(tracks.slice(0, 2)).toEqual(tracks.slice(2));
      const [a, b] = await page
        .locator("yta-realtime-chart")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
      expect(a.width).toBeGreaterThan(240);
      expect(a.height).toBeGreaterThan(100);
      expect(width < 680 ? a.bottom <= b.top : a.right <= b.left).toBe(true);
    }
  }
  await page.setViewportSize({ width: 320, height: 568 });
  for (const name of ["Last 48 hours", "Last 60 minutes"]) {
    const sort = page.getByRole("button", { name });
    await sort.tap();
    await expect(sort).toHaveAttribute("data-sorted", "1");
  }
});
