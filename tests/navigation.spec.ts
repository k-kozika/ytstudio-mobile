import { expect, test } from "@playwright/test";
import { extra, fit, studio } from "./fixture";

test("native touch click can still reach the link after Polymer starts to close the drawer", async ({
  page,
}) => {
  await studio(
    page,
    `<div class="ytcpEntityPageLayout">
    <div class="ytcpEntityPageNavAndMainContent">
      <ytcp-navigation-drawer id="nav-drawer" class="ytcpEntityPageNavigationDrawer ytcpEntityPageNavigationDrawerOverlaid"
        style="--navigation-drawer-expanded-width:248px;--navigation-drawer-collapsed-width:80px">
        <nav id="left-nav" class="ytcp-navigation-drawer">
          <a id="menu-item-1" class="menu-item-link ytcp-navigation-drawer" role="menuitem" href="#content">
            <div class="nav-item-text ytcp-navigation-drawer" style="width:210px;height:48px">Content</div>
          </a>
        </nav>
      </ytcp-navigation-drawer>
      <main id="main" class="ytcpEntityPageMain">Dashboard</main>
    </div></div>`,
  );
  const drawer = page.locator("#nav-drawer");
  await drawer.evaluate((el) => {
    // Studio receives "tap" on touchend, but its router listens to click.
    el.addEventListener("touchend", () => {
      el.setAttribute("animating-nav", "");
      el.setAttribute("collapsed-nav", "");
    });
    document.addEventListener("click", (event) => {
      if ((event.target as Element).closest("a[href]"))
        document.querySelector("main")!.textContent = "Content";
    });
  });
  await page.locator("#menu-item-1").tap();
  await expect(page).toHaveURL(/#content$/);
  await expect(page.locator("main")).toHaveText("Content");
  await drawer.evaluate((el) => el.removeAttribute("animating-nav"));
  await expect(drawer).toBeHidden();
  await expect(page.locator("main")).toHaveCSS("width", "390px");
});

test("fast navigation to subtitles releases the drawer after opening finishes", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-entity-page>
    <ytcp-navigation-drawer id="nav-drawer" animating-nav>
      <a href="#translations" role="menuitem">Subtitles</a>
    </ytcp-navigation-drawer>
    <main><button>Edit subtitles</button></main>
  </ytcp-entity-page>`,
  );
  const drawer = page.locator("#nav-drawer");
  await drawer.evaluate((el) => {
    el.querySelector("a")!.addEventListener("click", () =>
      el.dispatchEvent(new CustomEvent("menu-link-tap", { bubbles: true })),
    );
    el.parentElement!.addEventListener("nav-update-collapse-state", (e) => {
      el.setAttribute(
        "data-close-count",
        String(Number(el.getAttribute("data-close-count")) + 1),
      );
      if (
        !el.hasAttribute("animating-nav") &&
        (e as CustomEvent).detail === true
      )
        el.setAttribute("collapsed-nav", "");
    });
  });
  await page.getByRole("menuitem").tap();
  await expect(page).toHaveURL(/#translations$/);
  await expect(drawer).not.toHaveAttribute("data-close-count");
  await drawer.evaluate((el) => el.removeAttribute("animating-nav"));
  await expect(drawer).toBeHidden();
  await expect(drawer).toHaveAttribute("data-close-count", "1");
  await page.getByText("Edit subtitles").tap();
  await page.setViewportSize({ width: 1400, height: 800 });
  await drawer.evaluate(async (el) => {
    el.removeAttribute("collapsed-nav");
    el.setAttribute("animating-nav", "");
    el.dispatchEvent(new CustomEvent("menu-link-tap", { bubbles: true }));
    el.removeAttribute("animating-nav");
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  await expect(drawer).not.toHaveAttribute("collapsed-nav", "");
  await expect(drawer).toHaveAttribute("data-close-count", "1");
});

test("settings menu, forms, permission rows and footer fit with the Studio styles", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-settings-dialog>
    <ytcp-dialog id="settings-dialog">
      <tp-yt-paper-dialog class="ytcp-dialog" id="dialog"
        style="display:flex;flex-direction:column;position:relative;min-width:384px;max-width:384px">
        <header id="header" class="ytcp-dialog">Settings</header>
        <div class="content ytcp-dialog" style="display:flex;flex:1">
          <ytcp-navigation class="ytcp-settings-dialog">
            <div class="nav-drawer ytcp-navigation">
              <ul id="menu" class="ytcp-navigation">${[
                "全般",
                "チャンネル",
                "アップロード動画のデフォルト設定",
                "権限",
                "コミュニティの管理",
                "クリエイターの属性",
                "契約",
              ]
                .map(
                  (
                    title,
                  ) => `<li class="menu-item ytcp-navigation"><div class="ve-container ytcp-navigation">
                  <span class="title-text ytcp-navigation">${title}</span></div></li>`,
                )
                .join("")}
              </ul>
            </div>
            <div id="content" class="ytcp-navigation">
              <ytcp-settings-studio-default style="display:block">
                <div id="currency-container" class="ytcp-settings-studio-default">Currency</div>
              </ytcp-settings-studio-default>
              <ytcp-community-settings style="display:block">
                <div class="viewer-post-settings-subcontainer ytcp-community-settings">
                  <div id="viewer-post-enablement-type-select" class="ytcp-community-settings">Type</div>
                  <div id="viewer-post-moderation-type-select" class="ytcp-community-settings">Moderation</div>
                </div>
              </ytcp-community-settings>
              <ytcp-permissions-user-table><div id="user-table" class="ytcp-permissions-user-table">Access</div></ytcp-permissions-user-table>
            </div>
          </ytcp-navigation>
        </div>
        <div class="footer ytcp-dialog"><button id="cancel-button">Close</button><button>Save</button></div>
      </tp-yt-paper-dialog>
    </ytcp-dialog></ytcp-settings-dialog>`,
    ["dialogs"],
  );
  for (const width of [320, 390, 430, 768, 820]) {
    await page.setViewportSize({ width, height: width === 820 ? 390 : 720 });
    await fit(
      page,
      "body,#dialog,.content,ytcp-navigation,.nav-drawer,#menu,#content,ytcp-permissions-user-table",
    );
    await expect(page.locator("#cancel-button")).toBeInViewport();
    await expect(page.locator("#currency-container")).toBeInViewport();
    const content = await page.locator("#content").boundingBox();
    expect(content!.width).toBeGreaterThan(width - 30);
    expect(content!.height).toBeGreaterThan(76);
  }
});

test("standalone Create Stream stays below the live header and navigation", async ({
  page,
}) => {
  await studio(
    page,
    `<ytls-core-app>
    <div id="content" class="ytls-core-app">
      <div id="header-container" class="ytls-core-app">
        <ytls-header><header class="ytls-header">
          <div class="left-section ytls-header">
            <button id="collapse-expand-icon" onclick="document.querySelector('ytls-navigation').toggleAttribute('collapsed-nav')">Menu</button>
          </div>
        </header></ytls-header>
      </div>
      <div id="body-container" class="ytls-core-app">
        <ytls-navigation collapsed-nav><nav id="left-nav" class="ytls-navigation" style="width:226px">
          <a href="#manage">Manage</a>
        </nav></ytls-navigation>
        <div id="page-container" class="ytls-core-app">
          <div id="page" class="ytls-core-app">
            <ytls-live-dashboard-page-renderer>
              <div id="main-section" class="ytls-live-dashboard-page-renderer">
                <ytls-broadcast-create-dialog for-standalone-webcam-flow>
                  <tp-yt-paper-dialog id="dialog" class="ytls-broadcast-create-dialog"
                    style="display:block;position:fixed;left:0;top:0;z-index:2400">
                    <div class="dialog-content ytls-broadcast-create-dialog">
                      <div class="header ytls-broadcast-create-dialog">
                        <div class="title-row ytls-broadcast-create-dialog">Create Stream</div>
                        <div id="stepper"><div style="width:680px">Details, customization, visibility</div></div>
                      </div>
                      <div id="scrollable-content" class="ytls-broadcast-create-dialog">
                        <div class="step-content ytls-broadcast-create-dialog" style="height:940px">Details</div>
                      </div>
                      <div class="footer ytls-broadcast-create-dialog"><button id="next-button">Next</button></div>
                    </div>
                  </tp-yt-paper-dialog>
                </ytls-broadcast-create-dialog>
              </div>
            </ytls-live-dashboard-page-renderer>
          </div>
        </div>
      </div>
    </div></ytls-core-app>`,
    [extra, "dialogs"],
  );
  for (const width of [320, 390, 820]) {
    await page.setViewportSize({ width, height: width === 820 ? 390 : 640 });
    const panel = await page.locator("#dialog").boundingBox();
    const header = await page.locator("ytls-header").boundingBox();
    expect(panel!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    await fit(page, "body,#dialog,.dialog-content,#main-section");
    await expect(page.locator("#next-button")).toBeInViewport({ ratio: 1 });
  }
  await page.locator("#collapse-expand-icon").tap();
  await page.getByText("Manage").tap();
  await expect(page).toHaveURL(/#manage$/);
});

test("header uses real available space, including after delayed controls and rotation", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-header class="ytcpAppHeaderHost">
    <header class="ytcpAppHeaderHeader">
      <button class="ytcpAppHeaderCollapseExpandIcon" style="width:40px">☰</button>
      <ytcp-home-button style="width:110px">Studio</ytcp-home-button>
      <ytcp-omnisearch class="ytcpAppHeaderOmnisearch"><input></ytcp-omnisearch>
      <div class="ytcpAppHeaderRightSection"><div class="ytcpAppHeaderRightSectionContent">
        <div class="ytcpAppHeaderIconsSection">
          <button class="ytcpAppHeaderSearchIcon" style="width:40px">🔍</button>
          <div hidden></div><button id="help" style="width:40px">?</button>
          <button style="width:40px">N</button>
        </div>
        <button class="ytcpAppHeaderCreateIcon" style="width:84px">Create</button>
        <button style="width:34px">Me</button>
      </div></div>
    </header>
  </ytcp-header>`,
  );
  const more = page.locator(".ysm-more");
  const search = page.locator(".ytcpAppHeaderSearchIcon");
  await expect(more).toHaveCount(1);
  await expect(more).toBeHidden();
  await page.locator(".ytcpAppHeaderIconsSection").evaluate((el) => {
    el.insertAdjacentHTML(
      "afterend",
      '<button class="ytcpAppHeaderCreatorChatTriggerTextButton" style="width:145px">Ask Studio</button>',
    );
  });
  await expect(more).toBeVisible();
  const before = await search.boundingBox();
  await more.tap();
  await expect(page.locator("#help")).toBeInViewport();
  await expect(page.getByText("Ask Studio")).toBeInViewport();
  expect(await search.boundingBox()).toEqual(before);
  await search.tap();
  await expect(page.locator("input")).toBeFocused();
  await page.locator(".ysm-close-search").tap();
  await more.tap();
  await page.setViewportSize({ width: 600, height: 390 });
  await expect(more).toBeHidden();
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#help")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(more).toBeVisible();
  await page
    .locator(".ytcpAppHeaderCreatorChatTriggerTextButton")
    .evaluate((el) => el.remove());
  await expect(more).toBeHidden();
  await fit(page, "body,header");
});

test("Create keeps native tap immediately after navigation and after header replacement", async ({
  page,
}) => {
  await studio(
    page,
    `<header class="ytcpAppHeaderHeader">
    <ytcp-button class="ytcpAppHeaderCreateIcon"><button><span>Create</span></button></ytcp-button>
    </header><a href="#content">Content</a><div role="menu" hidden>Upload</div>`,
  );
  await page.evaluate(() => {
    const menu = document.querySelector<HTMLElement>("[role=menu]")!;
    const link = document.querySelector("a")!;
    const header = document.querySelector("header")!;
    let recentTouch = false;
    link.addEventListener("click", () => {
      recentTouch = true;
      header.replaceChildren(header.firstElementChild!.cloneNode(true));
    });
    // During Polymer's mouse-cancellation window the same compatibility
    // click that normally generates a tap cannot be used to open Create.
    document.addEventListener(
      "click",
      (e) => {
        if (
          recentTouch &&
          (e.target as Element).closest(".ytcpAppHeaderCreateIcon")
        ) {
          e.stopPropagation();
          menu.setAttribute("duplicate-click", "");
        }
      },
      true,
    );
    header.addEventListener("touchend", (preventer) =>
      preventer.target!.dispatchEvent(
        new CustomEvent("tap", { bubbles: true, detail: { preventer } }),
      ),
    );
    header.addEventListener("tap", () => {
      menu.hidden = !menu.hidden;
    });
  });
  await page.getByText("Content").tap();
  await expect(page).toHaveURL(/#content$/);
  await page.getByText("Create").tap();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menu")).not.toHaveAttribute(
    "duplicate-click",
    "",
  );
});

for (const variant of ["polymer", "new"]) {
  test(
    "search stays above late results and releases Create on selection (" +
      variant +
      ")",
    async ({ page }) => {
      const focused =
        variant === "polymer" ? "focused" : "ytcpAppOmnisearchFocused";
      await studio(
        page,
        `<ytcp-header class="ytcpAppHeaderHost">
      <header class="ytcpAppHeaderHeader">
        <ytcp-omnisearch class="ytcpAppHeaderOmnisearch ytcpAppOmnisearchHost">
          <div id="search-layer" class="ytcp-omnisearch ytcpAppOmnisearchSearchLayer">
            <form class="ytcp-omnisearch"><input id="query-input" class="ytcp-omnisearch ytcpAppOmnisearchQueryInput"></form>
            <div id="results" class="ytcp-omnisearch ytcpAppOmnisearchResults"></div>
          </div>
        </ytcp-omnisearch>
        <div class="ytcpAppHeaderRightSection"><div class="ytcpAppHeaderRightSectionContent">
          <div class="ytcpAppHeaderIconsSection"><button class="ytcpAppHeaderSearchIcon">Search</button></div>
          <ytcp-button class="ytcpAppHeaderCreateIcon"><button>Create</button></ytcp-button>
        </div></div>
      </header>
    </ytcp-header>`,
        ["omnisearch_results", "video_list"],
      );
      const input = page.locator("input");
      await page.getByText("Search").tap();
      await expect(input).toBeFocused();
      const initialY = (await input.boundingBox())!.y;
      await page.locator("ytcp-omnisearch").evaluate((el, focusClass) => {
        el.classList.add(focusClass, "expanded", "ytcpAppOmnisearchExpanded");
        const results = el.querySelector("#results")!;
        results.innerHTML =
          "<ytcp-omnisearch-results><ytcp-video-row>" +
          '<div id="row-container" class="ytcp-video-row"><div class="cell-body ytcp-video-row" style="min-width:300px;flex:0 0 300px">' +
          '<a href="#video">Open video</a></div></div></ytcp-video-row>' +
          '<div style="height:730px">More results</div></ytcp-omnisearch-results>';
        results
          .querySelector("a")!
          .addEventListener("click", () =>
            el.classList.remove(
              focusClass,
              "expanded",
              "ytcpAppOmnisearchExpanded",
            ),
          );
      }, focused);
      const results = page.locator("#results");
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        await expect(input).toBeInViewport({ ratio: 1 });
        await expect(results).toBeInViewport({ ratio: 0.99 });
        const box = (await input.boundingBox())!;
        expect(box.y).toBeCloseTo(initialY);
        expect((await results.boundingBox())!.y).toBeGreaterThanOrEqual(
          box.y + box.height,
        );
        await fit(page, "#results,#row-container");
      }
      await results.evaluate((el) => {
        el.scrollTop = 150;
      });
      await expect(input).toBeInViewport({ ratio: 1 });
      await input.fill("Test");
      await page.getByText("Open video").tap();
      await expect(page).toHaveURL(/#video$/);
      await expect(input).toBeHidden();
      await page.getByText("Create").tap();
    },
  );
}

test("inbox spans both sides of its bell and stays within the viewport after refit", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-inbox-trigger style="position:fixed;left:144px;width:40px;height:40px">Bell</ytcp-inbox-trigger>
    <ytcp-inbox-dialog><ytcp-dialog id="inbox-dialog" class="dialog ytcp-inbox-dialog">
      <tp-yt-paper-dialog id="dialog" class="ytcp-dialog"
        style="display:flex;flex-direction:column;position:fixed;left:0;top:46px;min-width:448px;max-width:184px;height:600px;max-height:600px">
        <div class="header ytcp-dialog" style="height:52px">Notifications</div>
        <div class="content ytcp-dialog"><div class="ytcp-dialog-slot-content ytcp-inbox-dialog">
          <ytcp-inbox class="featuresYtcpInboxHost"><div style="flex:none;height:820px">Notifications</div>
            <button>Last item</button></ytcp-inbox>
        </div></div>
      </tp-yt-paper-dialog>
    </ytcp-dialog></ytcp-inbox-dialog>`,
    ["dialogs"],
  );
  const inbox = page.locator("tp-yt-paper-dialog");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await inbox.evaluate((el) => {
      el.style.maxWidth = "184px";
      el.style.left = "0px";
    });
    await expect(inbox).toBeInViewport({ ratio: 0.99 });
    await expect(inbox).toHaveCSS("width", Math.min(448, width - 16) + "px");
    const box = (await inbox.boundingBox())!;
    expect(box.x + box.width).toBeCloseTo(width - 8);
    expect(box.y + box.height).toBeLessThanOrEqual(height - 7);
    await fit(page, "#dialog,.content,ytcp-inbox");
  }
  await page.getByText("Last item").tap();
});

test("Create → Go live reaches the native anchor once before the menu disappears on touch", async ({
  page,
}) => {
  await studio(
    page,
    `<header class="ytcpAppHeaderHeader">
    <ytcp-button class="ytcpAppHeaderCreateIcon"><button>Create</button></ytcp-button></header>
    <button id="behind" style="position:absolute;top:52px;width:240px;height:60px">Behind</button>
    <ytcp-text-menu class="ytcpAppHeaderCreationMenu" style="display:none;position:absolute;top:48px;width:248px">
      <tp-yt-paper-item class="tp-yt-paper-item ytcp-text-menu" has-anchor>
        <ytcp-ve class="ytcp-text-menu"><a class="ytcp-text-menu" href="/channel/example/livestreaming?from=create">
          <span style="display:block;width:100%">Go live</span>
        </a></ytcp-ve>
      </tp-yt-paper-item>
      <button>Upload</button>
    </ytcp-text-menu><output></output>`,
  );
  await page.evaluate(() => {
    const menu = document.querySelector<HTMLElement>("ytcp-text-menu")!;
    const log = document.querySelector("output")!;
    let lastTouch: EventTarget | null = null;
    // A click on a different target from the last touch is dropped by Polymer.
    document.addEventListener("touchend", (e) => {
      lastTouch = e.target;
    });
    document.addEventListener(
      "click",
      (e) => {
        if (!e.isTrusted && e.target !== lastTouch) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    for (const host of [document.querySelector("header")!, menu]) {
      host.addEventListener("touchend", (preventer) =>
        preventer.target!.dispatchEvent(
          new CustomEvent("tap", { bubbles: true, detail: { preventer } }),
        ),
      );
    }
    document.querySelector("header")!.addEventListener("tap", () => {
      menu.style.display = "block";
    });
    menu.addEventListener("tap", (e) => {
      const item = e.target as Element;
      if (item.closest("a")) log.value += "selected ";
      else log.value += "upload ";
      requestAnimationFrame(() => {
        menu.style.display = "none";
      });
    });
    document.addEventListener("click", (e) => {
      const target = e.target as Element;
      if (target.closest("#behind")) log.value += "behind ";
      const link = target.closest("a");
      if (!link) return;
      e.preventDefault();
      history.pushState({}, "", link.href);
      log.value += "routed ";
    });
  });
  const menu = page.locator("ytcp-text-menu");
  await page.getByText("Create").tap();
  await expect(page.getByRole("link")).toHaveCSS("min-height", "44px");
  await page.getByText("Go live").tap();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(
    /\/channel\/example\/livestreaming\?from=create$/,
  );
  await expect(page.locator("output")).toHaveText("selected routed");
  await page.getByText("Create").tap();
  await page.getByText("Upload").tap();
  await expect(menu).toBeHidden();
  await expect(page.locator("output")).toHaveText("selected routed upload");
  await page.getByText("Create").tap();
  await page.getByText("Go live").click();
  await expect(page.locator("output")).toHaveText(
    "selected routed upload routed",
  );
});
