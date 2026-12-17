import { expect, test } from "@playwright/test";
import { fit, script, studio } from "./fixture";

test("initial viewport, late styles, responsive dashboard and desktop restoration", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcd-channel-dashboard two-columns>
    <div class="main ytcd-channel-dashboard"><div class="cards ytcd-channel-dashboard">
    ${["left", "middle", "right"]
      .map(
        (
          id,
        ) => `<ytcd-card-column class="column ${id}-column ytcd-channel-dashboard">
    <div class="card ytcd-card-column">card</div></ytcd-card-column>`,
      )
      .join("")}
    </div></div></ytcd-channel-dashboard>`,
    ["channel_dashboard"],
  );
  await page.addScriptTag({ path: script });
  await page.evaluate(() => {
    const meta = document.createElement("meta");
    meta.name = "viewport";
    meta.content = "width=960";
    document.head.append(meta);
  });
  await expect(page.locator("meta[name=viewport]")).toHaveCount(1);
  await expect(page.locator("meta[name=viewport]")).toHaveAttribute(
    "content",
    "width=device-width, initial-scale=1, viewport-fit=cover",
  );
  await expect(page.locator("#ysm-style")).toHaveCount(1);
  for (const width of [
    320, 375, 390, 430, 679, 680, 768, 820, 900, 901, 1024, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page
      .locator("ytcd-channel-dashboard")
      .evaluate(
        (el, two) => el.toggleAttribute("two-columns", two),
        width <= 900,
      );
    const columns = await page
      .locator(".column")
      .evaluateAll(
        (els) =>
          new Set(
            els
              .filter((e) => e.clientWidth)
              .map((e) => e.getBoundingClientRect().x),
          ).size,
      );
    expect(columns, "width=" + width).toBe(
      width < 680 ? 1 : width <= 900 ? 2 : 3,
    );
    await fit(page, "body,.main,.cards");
  }
});

test.describe("narrow desktop window", () => {
  test.use({ hasTouch: false });
  test("header search, original navigation and actions", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await studio(
      page,
      `<div class="ytcpEntityPageLayout"><div id="main-container" class="ytcpEntityPageMainContainer ytcpEntityPageMainContainerNavInOverlay">
      <ytcp-header class="ytcpAppHeaderHost">
        <header class="ytcpAppHeaderHeader">
          <button class="ytcpAppHeaderCollapseExpandIcon" onclick="document.getElementById('nav-drawer').toggleAttribute('collapsed-nav')">Menu</button>
          <ytcp-home-button>Studio</ytcp-home-button>
          <ytcp-omnisearch class="ytcpAppHeaderOmnisearch"><input type="text"></ytcp-omnisearch>
          <div class="ytcpAppHeaderRightSection"><div class="ytcpAppHeaderRightSectionContent">
            <div class="ytcpAppHeaderIconsSection"><button class="ytcpAppHeaderSearchIcon">検索</button><button>ヘルプ</button></div>
            <button class="ytcpAppHeaderCreateIcon">作成</button><button>自分</button>
          </div></div>
        </header>
      </ytcp-header>
      <div class="ytcpEntityPageNavAndMainContent">
        <ytcp-navigation-drawer id="nav-drawer" class="ytcpEntityPageNavigationDrawer" collapsed-nav>Contents</ytcp-navigation-drawer>
        <div class="ytcpEntityPageNavDrawerCollapsedPlaceholder"></div>
        <main class="ytcpEntityPageMain" id="main">Main</main>
      </div></div></div>`,
    );
    await expect(page.locator("#main")).toHaveCSS("width", "320px");
    await fit(page, "header,#main-container");
    await expect(page.locator("#nav-drawer")).toBeHidden();
    await page.getByText("Menu").click();
    await expect(page.locator("#nav-drawer")).toBeVisible();
    await expect(page.locator("#main")).toHaveCSS("width", "320px");
    await page.getByText("Menu").click();
    await page.getByText("検索").click();
    await expect(page.locator("input")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("input")).toBeHidden();
    await expect(page.locator(".ysm-more")).toBeHidden();
    await expect(page.getByText("ヘルプ")).toBeVisible();
    await page.locator(".ytcpAppHeaderIconsSection").evaluate((el) => {
      el.insertAdjacentHTML(
        "beforeend",
        '<button style="width:126px">追加の操作</button>',
      );
    });
    const position = async () =>
      page.locator(".ytcpAppHeaderSearchIcon").boundingBox();
    await expect(page.locator(".ysm-more")).toBeVisible();
    const start = await position();
    await page.getByLabel("その他の操作").click();
    await expect(page.getByText("ヘルプ")).toBeVisible();
    expect(await position()).toEqual(start);
    await expect(page.getByText("追加の操作")).toBeInViewport({ ratio: 1 });
    await page.locator("main").click();
    await expect(page.getByText("ヘルプ")).toBeHidden();
    expect(await position()).toEqual(start);
    await page.setViewportSize({ width: 540, height: 800 });
    await expect(page.locator(".ysm-more")).toBeHidden();
    await expect(page.getByText("ヘルプ")).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator(".ysm-more")).toBeHidden();
    await expect(page.getByText("ヘルプ")).toBeVisible();
    await expect(page.locator("#nav-drawer")).toBeVisible();
  });
});

test("cards keep original video, actions and checkboxes across SPA updates", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await studio(
    page,
    `<ytcp-video-section>
    <ytcp-video-section-content style="min-width:1014px;width:1014px;display:block">
    <div id="header"><ytcp-table-header>
      ${["", "動画", "公開設定", "視聴回数"].map((text) => `<span class="cell-header">${text}</span>`).join("")}
    </ytcp-table-header></div>
    <ytcp-video-row><div class="ytcp-video-row" id="row-container">
      <div class="cell-body tablecell-selection ytcp-video-row"><input type="checkbox"></div>
      <div class="cell-body tablecell-video ytcp-video-row" style="min-width:360px">
        <ytcp-video-list-cell-video show-hover-items class="ytcp-video-row">
          <div id="video-thumbnail" class="ytcp-video-list-cell-video"><div id="video-thumbnail-container" class="ytcp-video-list-cell-video"></div></div>
          <div class="right-section ytcp-video-list-cell-video">
            <div class="video-title-wrapper ytcp-video-list-cell-video"><a id="video-title" class="ytcp-video-list-cell-video" href="#video">${"長いタイトル".repeat(5)}</a></div>
            <div class="video-under-title-wrapper ytcp-video-list-cell-video">Description</div>
          </div></ytcp-video-list-cell-video></div>
      <div class="cell-body tablecell-visibility ytcp-video-row">公開</div>
      <div class="cell-body tablecell-views ytcp-video-row">123</div>
    </div></ytcp-video-row></ytcp-video-section-content></ytcp-video-section>`,
    ["dialogs", "video_list"],
  );
  await page.locator("#row-container").evaluate((el) =>
    el.addEventListener(
      "mouseover",
      () => {
        el.querySelector(".right-section")!.insertAdjacentHTML(
          "beforeend",
          '<div id="hover-items"><a href="#stats">分析</a></div>',
        );
      },
      { once: true },
    ),
  );
  const details = page.getByRole("button", { name: "詳細・操作" });
  await expect(details).toBeVisible();
  await expect(page.locator(".tablecell-views")).toBeHidden();
  await fit(
    page,
    "body,ytcp-video-section,#row-container,.right-section,.video-title-wrapper",
  );
  await page.locator("input").tap();
  await details.tap();
  await expect(page.locator("input")).toBeChecked();
  await expect(page.locator(".tablecell-views")).toBeVisible();
  await expect(page.locator(".tablecell-views")).toHaveAttribute(
    "data-ysm-label",
    "視聴回数",
  );
  await page.getByText("分析").tap();
  await expect(page).toHaveURL(/#stats$/);
  await details.tap();
  await page.locator("ytcp-video-row").evaluate((el) => {
    const next = el.cloneNode(true) as HTMLElement;
    next.querySelector("button")!.remove();
    el.replaceWith(next);
  });
  await expect(details).toHaveCount(1);
  await page.setViewportSize({ width: 820, height: 390 });
  await expect(page.locator(".ysm-details")).toBeHidden();
  await expect(page.locator(".tablecell-views")).toBeVisible();
  await fit(page, "body");
});

test("fixed player and preview options, RTL, short viewport and zoomable text", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-video-details-section dir="rtl" style="display:block">
    <ytcp-video-metadata-editor id="video-metadata-editor" class="ytcp-video-details-section">
      <div class="left-col ytcp-video-metadata-editor"><div contenteditable="true">title</div></div>
      <ytcp-video-metadata-editor-sidepanel class="ytcp-video-metadata-editor">
        <ytcp-video-info class="ytcpVideoInfoHost">
          <div class="ytcpVideoInfoVideoPreviewContainer">
            <ytcp-html5-video-player class="ytcpVideoInfoPlayer" style="display:block;width:352px;height:198px"></ytcp-html5-video-player>
          </div>
        </ytcp-video-info>
      </ytcp-video-metadata-editor-sidepanel>
    </ytcp-video-metadata-editor>
  </ytcp-video-details-section>`,
    ["dialogs", "video_metadata_editor"],
  );
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  for (const width of [390, 320, 768]) {
    const height = width === 768 ? 375 : 680;
    await page.setViewportSize({ width, height });
    await expect(page.locator("html")).toHaveCSS("--ysm-height", height + "px");
    await fit(
      page,
      "body,#video-metadata-editor,ytcp-video-metadata-editor-sidepanel,.ytcpVideoInfoVideoPreviewContainer",
    );
    const preview = await page.locator(".ytcpVideoInfoPlayer").boundingBox();
    expect(preview!.width).toBeLessThanOrEqual(width);
    expect(preview!.width / preview!.height).toBeCloseTo(16 / 9, 1);
  }
  await page.locator(".ysm-preview").tap();
  await expect(page.locator("ytcp-video-info")).toBeHidden();
  await page.locator(".ysm-preview").tap();
  await expect(page.locator("ytcp-video-info")).toBeVisible();
  await page
    .locator("ytcp-video-metadata-editor-sidepanel")
    .evaluate((el) => el.replaceWith(el.cloneNode(true)));
  await expect(page.locator(".ysm-preview")).toHaveCount(1);
  await page.locator(".ysm-preview").tap();
  await expect(page.locator("ytcp-video-info")).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator("ytcp-video-info")).toBeVisible();
});
