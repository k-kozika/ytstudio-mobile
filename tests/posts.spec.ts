import { expect, test } from "@playwright/test";
import { extra, fit, studio } from "./fixture";

const filters = `<div class="ytcpPostSectionContentStuckToLeftHeader" style="width:824px">
  <ytcp-post-filter class="ytcpPostFilterHost ytcpPostFilterHostWithViewerPostList">
    <ytcp-filter-bar type="hidden"><ytcp-icon-button id="filter-icon" class="ytcp-filter-bar"></ytcp-icon-button>
      <ytcp-chip-bar id="chip-bar" class="ytcp-filter-bar">
        <div class="chip-and-bar ytcp-chip-bar">
          <button style="width:96px">公開済み</button><button style="width:82px">人気順</button>
          <input id="text-input" class="text-input ytcp-chip-bar" placeholder="フィルタ">
        </div>
      </ytcp-chip-bar>
    </ytcp-filter-bar>
  </ytcp-post-filter>
</div>`;

test("viewer post empty state, filter and action stay fully visible after resize", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-post-section class="ytcpPostSectionHost">
    <ytcp-post-section-content class="ytcpPostSectionContentHost" style="width:824px">
      <div class="ytcpPostSectionContentHeader">${filters}</div>
      <div class="ytcpPostSectionContentNoContent">
        <img width="320" height="120" alt="">
        <div class="ytcpPostSectionContentNoContentHeader">視聴者の投稿を確認する</div>
        <div class="ytcpPostSectionContentNoContentMessage">${"コミュニティの説明文".repeat(5)}</div>
        <div><button class="ytcpPostSectionContentZeroPostsButton" style="width:200px">設定を開く</button></div>
      </div>
    </ytcp-post-section-content>
  </ytcp-post-section>`,
  );
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    await fit(
      page,
      "body,ytcp-post-section,ytcp-post-section-content,ytcp-post-filter,ytcp-chip-bar,.ytcpPostSectionContentNoContent",
    );
    const action = await page.getByText("設定を開く").boundingBox();
    expect(action!.x + action!.width / 2).toBeCloseTo(width / 2, 0);
    expect(
      (await page.getByPlaceholder("フィルタ").boundingBox())!.width,
    ).toBeGreaterThan(80);
  }
});

for (const held of [false, true]) {
  test(
    "viewer posts keep native controls and labels for " +
      (held ? "held posts" : "published posts"),
    async ({ page }) => {
      const cols = held
        ? ["selection", "post", "review-reason", "author", "date"]
        : ["selection", "post", "author", "date", "comments", "likes"];
      const actions = held
        ? ["Approve", "Remove", "Report", "Hide"]
        : ["Comment", "Like", "Dislike", "Heart", "More"];
      const style = (col: string) =>
        "min-width:" +
        (col === "post" ? 300 : col === "selection" ? 48 : 100) +
        "px;flex:1 0 auto;padding:0 12px";
      const post = `<div class="ytcpPostRowPostThumbnail"><a href="#details">
        <div class="ytcpPostRowThumbnail ytcpPostThumbnailHost ytcpPostThumbnailHostThumbnailTypePostListItem"></div>
      </a></div>
      <div class="ytcpPostRowPostDetails ytcpPostRowPostDetailsWithNudge">
        <div class="ytcpPostRowPostContentTextContainer">
          <div class="ytcpPostRowPostContentText">${"LongPost".repeat(9)}</div>
        </div>
        <div class="ytcpPostRowPostActionsContainer">
          ${actions.map((name) => '<button aria-label="' + name + '" class="ytcpPostRowPostActionButton">+</button>').join("")}
        </div>
      </div>`;
      await studio(
        page,
        `<ytcp-post-section class="ytcpPostSectionHost">
      <ytcp-post-section-content class="ytcpPostSectionContentHost" style="width:824px">
        <div class="ytcpPostSectionContentHeader">${filters}
          <ytcp-table-header class="ytcpPostSectionContentTableHeader">
            ${cols
              .map(
                (
                  col,
                ) => `<div class="cell-header ytcp-table-header tablecell-${col}" style="${style(col)}">
              ${
                col === "selection"
                  ? '<input type="checkbox" aria-label="All">'
                  : '<h3 class="header-name">' + col + "</h3>"
              }</div>`,
              )
              .join("")}
          </ytcp-table-header>
        </div>
        <ytcp-post-row class="ytcpPostRowHost">
          <div class="ytcpPostRowRowContainer">
          ${cols
            .map(
              (
                col,
              ) => `<div class="cell-body tablecell-${col}" style="${style(col)}">
            ${
              col === "selection"
                ? '<input type="checkbox" aria-label="Select">'
                : col === "post"
                  ? post
                  : col === "author"
                    ? "username".repeat(10)
                    : "value"
            }</div>`,
            )
            .join("")}
          </div>
        </ytcp-post-row>
        <div class="ytcpPostSectionContentFooterContainer">
          <ytcp-table-footer class="ytcpPostSectionContentFooter">
            <div id="page-control-container" class="ytcp-table-footer"><span>Rows per page</span>
              <span class="page-description ytcp-table-footer">1–20 of 34</span>
              <button>Previous</button><button>Next</button></div>
          </ytcp-table-footer>
        </div>
      </ytcp-post-section-content></ytcp-post-section>`,
      );
      const row = page.locator(".ytcpPostRowRowContainer");
      await row.evaluate((el) => el.classList.add("ytcpPostRowHighlighted"));
      for (const width of [320, 390, 768, 1024]) {
        await page.setViewportSize({ width, height: 720 });
        await expect(
          row.locator(held ? ".tablecell-review-reason" : ".tablecell-likes"),
        ).toHaveAttribute("data-ysm-label", held ? "review-reason" : "likes");
        await fit(
          page,
          "body,ytcp-post-section,ytcp-post-section-content,.ytcpPostRowRowContainer,.cell-body,.ytcpPostRowPostContentText,ytcp-table-footer",
        );
        await expect(row.locator(".ytcpPostRowPostContentText")).toBeVisible();
        await expect(row.getByRole("button")).toHaveCount(actions.length);
        const check = await row.getByRole("checkbox").boundingBox();
        const thumb = await row
          .locator(".ytcpPostRowPostThumbnail")
          .boundingBox();
        const first = await row.getByRole("button").first().boundingBox();
        expect(check!.x + check!.width).toBeLessThanOrEqual(thumb!.x);
        expect(first!.y).toBeGreaterThanOrEqual(thumb!.y + thumb!.height);
        expect(first!.height).toBeGreaterThanOrEqual(44);
      }
      await row.evaluate((el) => el.classList.remove("ytcpPostRowHighlighted"));
      await expect(row.getByRole("button").last()).toBeVisible();
      await row.getByRole("checkbox").tap();
      await expect(row.getByRole("checkbox")).toBeChecked();
      await page.setViewportSize({ width: 1366, height: 768 });
      await expect(row.getByRole("button").last()).toBeHidden();
    },
  );
}

test("each live recommendation fits and its siblings remain scrollable", async ({
  page,
}) => {
  await studio(
    page,
    `<ytls-recommendations-section>
    <div class="recommendations-container ytls-recommendations-section">
      ${'<ytls-recommendations-card class="ytlsRecommendationsCardHost ytls-recommendations-section"><div class="ytlsRecommendationsCardCard"><button>Learn more</button></div></ytls-recommendations-card>'.repeat(3)}
    </div></ytls-recommendations-section>`,
    [extra],
  );
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 600 });
    await fit(
      page,
      "body,ytls-recommendations-section,ytls-recommendations-card",
    );
    const carousel = page.locator(".recommendations-container");
    expect(
      await carousel.evaluate((el) => el.scrollWidth > el.clientWidth),
    ).toBe(true);
    await carousel.getByRole("button").last().tap();
    await expect(carousel.getByRole("button").last()).toBeInViewport();
  }
});
