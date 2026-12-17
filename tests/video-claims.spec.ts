import { expect, test, type Page } from "@playwright/test";
import { fit, studio } from "./fixture";

test("video card actions align links and standalone buttons below the thumbnail", async ({
  page,
}) => {
  const scope = "ytcp-video-list-cell-video";
  const icon = (link: boolean, i: number) => {
    const button = `<ytcp-icon-button id="action-${i}" class="${scope} ${link ? "" : "hover-item open-menu-button"}"
      style="padding:8px"><yt-icon style="display:block"></yt-icon></ytcp-icon-button>`;
    return `<ytcp-ve class="${scope}">${link ? `<a class="hover-item ${scope}" href="#item-${i}">${button}</a>` : button}</ytcp-ve>`;
  };
  await studio(
    page,
    `<ytcp-video-section-content style="display:block">
    <ytcp-video-row><div id="row-container" class="ytcp-video-row">
      <div class="cell-body tablecell-selection"><input type="checkbox"></div>
      <div class="cell-body tablecell-video">
        <ytcp-video-list-cell-video show-hover-items is-highlighted>
          <div id="video-thumbnail" class="${scope}"><div id="video-thumbnail-container" class="${scope}"></div></div>
          <div class="right-section ${scope}">
            <div class="video-title-wrapper ${scope}"><a id="video-title">${"長い動画タイトル".repeat(5)}</a></div>
            <div class="${scope}" id="hover-items">${[true, true, true, false, false].map(icon).join("")}</div>
          </div>
        </ytcp-video-list-cell-video>
      </div>
    </div></ytcp-video-row></ytcp-video-section-content>`,
    ["dialogs", "video_list"],
  );
  const toggle = page.getByRole("button", { name: "詳細・操作" });
  await toggle.tap();
  for (const width of [320, 390, 600]) {
    await page.setViewportSize({ width, height: 710 });
    await fit(page, "#row-container,#hover-items");
    const icons = await page
      .locator("#hover-items ytcp-icon-button")
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const r = button.getBoundingClientRect();
          const glyph = button
            .querySelector("yt-icon")!
            .getBoundingClientRect();
          return [
            r.width,
            r.height,
            glyph.width,
            glyph.height,
            glyph.x - r.x,
            glyph.y - r.y,
            r.y,
          ];
        }),
      );
    expect(icons).toHaveLength(5);
    expect(icons).toEqual(Array(5).fill([44, 44, 24, 24, 10, 10, icons[0][6]]));
    const thumb = (await page
      .locator("#video-thumbnail-container")
      .boundingBox())!;
    expect(icons[0][6]).toBeGreaterThanOrEqual(thumb.y + thumb.height);
  }
  await page.locator("#action-0").tap();
  await expect(page).toHaveURL(/#item-0$/);
  await toggle.tap();
  await expect(page.locator("#hover-items")).toBeHidden();
});

function claimDialog(host: string, contents: string, footer = "") {
  const title =
    host === "ytcr-video-home-dialog"
      ? "video-title"
      : host === "ytcr-video-actions-dialog"
        ? "content-title"
        : "dialog-subtitle";
  return `<${host}><ytcp-dialog id="dialog" class="${host}" scrollable>
    <tp-yt-paper-dialog id="dialog" class="ytcp-dialog" style="position:fixed;min-width:960px;height:822px;top:50px;left:74px">
      <div class="header ytcp-dialog"><div class="header-content ytcp-dialog">
        <div slot="primary-header" class="ytcp-dialog-slot-primary-header title ${host}">
          <div id="${title}" class="${title} ${host}">${"LongVideoTitle".repeat(12)}</div><h1 class="${host}">申し立て</h1>
        </div><div slot="secondary-header"><button class="close-button" style="width:44px;height:44px">×</button></div>
      </div></div>
      <div class="content ytcp-dialog"><div class="content ${host}" slot="content">${contents}</div></div>
      <div class="footer ytcp-dialog">${footer}</div>
    </tp-yt-paper-dialog>
  </ytcp-dialog></${host}>`;
}

const sizes = [
  [320, 568],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1024, 768],
];

async function resizeDialog(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  // main.ts measures visualViewport in the animation frame after resize.
  await expect(page.locator("html")).toHaveCSS("--ysm-height", height + "px");
}

test("claim overview removes the desktop table minima and keeps all row actions reachable", async ({
  page,
}) => {
  const row = `<div class="ytcrVideoContentListContentRowContainer"><ytcr-video-content-list-row>
    <div class="table-cell content-title ytcr-video-content-list-row"><div class="content-title-container ytcr-video-content-list-row">
      <div class="title-text ytcr-video-content-list-row">${"VeryLongTitle".repeat(3)}</div></div></div>
    <div class="table-cell content-type ytcr-video-content-list-row">音声</div>
    <div class="table-cell content-impact ytcr-video-content-list-row">
      <div class="impact-text ytcr-video-content-list-row">一部でブロック</div>
      <div class="action-buttons ytcr-video-content-list-row"><button style="width:102px">詳細を表示</button><button style="width:88px">対応する</button></div>
    </div>
  </ytcr-video-content-list-row></div>`;
  await studio(
    page,
    claimDialog(
      "ytcr-video-home-dialog",
      `<ytcr-video-home-section style="display:block">
    <div class="summary-section ytcr-video-home-section">
      <ytcr-impact-summary>影響</ytcr-impact-summary>
      <div class="thumbnail-section ytcr-video-home-section">
        <div class="thumbnail-container ytcr-video-home-section"></div><div class="thumbnail-text ytcr-video-home-section">動画</div>
      </div>
    </div>
    <div class="content-table ytcr-video-home-section"><ytcr-video-content-list class="ytcrVideoContentListHost">
      <div class="ytcrVideoContentListTableHeader">${["Title", "Type", "Impact"]
        .map(
          (name) =>
            '<div class="ytcrVideoContentListColumnHeader ytcrVideoContentListColumnHeaderContent' +
            name +
            '">' +
            name +
            "</div>",
        )
        .join("")}</div>
      ${row.repeat(8)}
    </ytcr-video-content-list></div>
  </ytcr-video-home-section>`,
    ),
    ["dialogs"],
  );
  for (const [width, height] of sizes) {
    await resizeDialog(page, width, height);
    await fit(
      page,
      "tp-yt-paper-dialog,.header-content,.title,.content,ytcr-video-content-list,ytcr-video-content-list-row",
    );
    const first = (await page.locator(".content-title").first().boundingBox())!;
    const type = (await page.locator(".content-type").first().boundingBox())!;
    expect(first.width).toBeGreaterThan(type.width);
    if (width < 680) expect(first.width).toBeGreaterThan(width / 2);
    const last = page.getByText("詳細を表示").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".close-button")).toBeInViewport({ ratio: 1 });
  }
});

test("claim details size the 16:9 player to the modal and scroll vertically to actions", async ({
  page,
}) => {
  const host = "ytcr-video-content-details-dialog";
  await studio(
    page,
    claimDialog(
      host,
      `<section class="video-preview ${host}">
    <ytcr-video-content-preview><div class="preview-container ytcr-video-content-preview">
      <div class="player-wrapper ytcp-video-player"></div></div></ytcr-video-content-preview>
    </section>
    <section class="video-metadata ${host}"><h2 class="${host}">音楽</h2><dl>
      <dt>権利者</dt><dd>${"Claimant".repeat(30)}</dd></dl></section>
    <section class="impact-list ${host}"><div style="height:370px">Impact</div></section>
    <section class="actions ${host}"><div class="actions-text ${host}">Next steps</div>
      <button class="actions-button ${host}">対応する</button></section>`,
    ),
    ["dialogs"],
  );
  for (const [width, height] of sizes) {
    await resizeDialog(page, width, height);
    await fit(
      page,
      "tp-yt-paper-dialog,.content,.video-metadata,.video-preview,.actions",
    );
    const dialog = (await page.locator("tp-yt-paper-dialog").boundingBox())!;
    expect(dialog.x).toBeGreaterThanOrEqual(12);
    expect(dialog.y).toBeGreaterThanOrEqual(12);
    expect(dialog.height).toBeLessThanOrEqual(Math.min(700, height - 24));
    const player = (await page.locator(".preview-container").boundingBox())!;
    const metadata = (await page.locator(".video-metadata").boundingBox())!;
    expect(player.height).toBeCloseTo((player.width * 9) / 16, 0);
    if (width < 680)
      expect(metadata.y).toBeGreaterThanOrEqual(player.y + player.height);
    else expect(metadata.x).toBeGreaterThanOrEqual(player.x + player.width);
    await page.locator(".actions-button").scrollIntoViewIfNeeded();
    await expect(page.locator(".actions-button")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".close-button")).toBeInViewport({ ratio: 1 });
  }
});

test("claim action chooser keeps the footer outside the scroll area", async ({
  page,
}) => {
  await studio(
    page,
    claimDialog(
      "ytcr-video-actions-dialog",
      '<button class="action-card-container ytcr-video-actions-dialog" style="height:160px">Action</button>'.repeat(
        5,
      ),
      '<div slot="secondary-footer"><button id="cancel-button">キャンセル</button><button disabled>次へ</button></div>',
    ),
    ["dialogs"],
  );
  for (const [width, height] of sizes) {
    await resizeDialog(page, width, height);
    await fit(page, "tp-yt-paper-dialog,.content,.footer");
    await page.getByText("Action").last().scrollIntoViewIfNeeded();
    await expect(page.locator("#cancel-button")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".close-button")).toBeInViewport({ ratio: 1 });
  }
});
