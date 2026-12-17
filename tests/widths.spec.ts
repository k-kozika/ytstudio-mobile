import { expect, test } from "@playwright/test";
import { extra, fit, studio } from "./fixture";
import { cases, markup, measureWidths, modules, sizes } from "./width-cases";

test("width audit keeps all measured surfaces inside the viewport and forms usable", async ({
  page,
}) => {
  await studio(page, markup, modules);
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    const values = await page.evaluate(measureWidths);
    expect(values).toHaveLength(cases.size);
    for (const [i, name] of [...cases.keys()].entries()) {
      expect
        .soft(values[i], name + " at " + width)
        .toBeLessThanOrEqual(width + 1);
      // A max-content footer with a single placeholder character is intentionally small.
      if (!name.endsWith("#footer"))
        expect.soft(values[i], name + " at " + width).toBeGreaterThan(125);
    }
  }
});

test("cropping scales both the bitmap and handle positions and preserves source coordinates", async ({
  page,
}) => {
  await studio(
    page,
    `<ytcp-banner-editor>
    <div id="canvas-container" class="ytcp-banner-editor">
      <div class="warning ytcp-banner-editor">Banner preview</div>
      <div class="canvas-parent ytcp-banner-editor">
        <canvas id="canvas" width="960" height="540"></canvas>
        <div class="drag ytcp-banner-editor" id="top-left-corner" style="left:240px;top:135px" role="button"></div>
      </div>
    </div>
  </ytcp-banner-editor>`,
    [extra],
  );
  const canvas = page.locator("canvas");
  await canvas.evaluate((el) =>
    el.addEventListener("mousedown", (e) => {
      const bounds = el.getBoundingClientRect();
      el.dataset.point = [e.pageX - bounds.left, e.pageY - bounds.top].join();
    }),
  );
  for (const width of [320, 768, 390]) {
    await page.setViewportSize({ width, height: 680 });
    await expect
      .poll(async () => Math.round((await canvas.boundingBox())!.width))
      .toBe(width);
    await fit(page, "body,#canvas-container,.canvas-parent");
    const box = (await canvas.boundingBox())!;
    const corner = (await page.locator("#top-left-corner").boundingBox())!;
    expect(Math.abs(corner.x - box.x - box.width / 4)).toBeLessThan(2);
    expect(Math.abs(corner.y - box.y - box.height / 4)).toBeLessThan(2);
    for (const input of [page.touchscreen, page.mouse]) {
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await canvas.evaluate((el) => delete el.dataset.point);
      if ("tap" in input) await input.tap(x, y);
      else await input.click(x, y);
      const [cx, cy] = (await canvas.getAttribute("data-point"))!
        .split(",")
        .map(Number);
      expect(Math.abs(cx - 480)).toBeLessThan(4);
      expect(Math.abs(cy - 270)).toBeLessThan(4);
    }
  }
});

test("copyright forms, group selection, notifications and language sections leave room for actions", async ({
  page,
}) => {
  await studio(
    page,
    `
    <ytcr-dispute-rationale-flow-step>
      <div class="rationale ytcr-dispute-rationale-flow-step"><textarea aria-label="Reason"></textarea></div>
      <div class="info-container ytcr-dispute-rationale-flow-step">Help</div>
    </ytcr-dispute-rationale-flow-step>
    <div class="YtaGroupEntityPickerHost" style="height:380px">
      <div class="YtaGroupEntityPickerLeftColumn"><input type="text" aria-label="Query"></div>
      <div class="YtaGroupEntityPickerRightColumn"><button>Selected item</button></div>
    </div>
    <ytcp-inbox-item class="ytcpInboxItemHost">
      <a class="ytcpInboxItemContentWrapper"><div class="ytcpInboxItemInboxItemContainer">
        <span class="ytcpInboxItemRoundedThumbnail"></span>
        <div class="ytcpInboxItemText ytcpInboxItemTextWithContentThumbnail">${"notification".repeat(10)}</div>
        <div class="ytcpInboxItemContentThumbnail"></div>
      </div></a><div class="ytcpInboxItemMenuContainer"><button>…</button></div>
    </ytcp-inbox-item>
    <div class="ytgnLanguageDialogContent">
      <div class="ytgnLanguageDialogContentSections">
        <section class="ytgnLanguageDialogMetadataSection">
          <div class="ytgnLanguageDialogMetadataTitle"><input aria-label="Title"></div>
        </section><div class="ytgnLanguageDialogLanguageDetails">
          <div class="ytgnLanguageDialogRow">Subtitles</div>
        </div>
      </div><aside class="ytgnLanguageDialogContentAside">Preview</aside>
    </div>`,
    modules,
  );
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 720 });
    await fit(
      page,
      "body,ytcr-dispute-rationale-flow-step,.ytcpInboxItemHost,.ytcpInboxItemInboxItemContainer,.YtaGroupEntityPickerHost,.ytgnLanguageDialogContent",
    );
    await page.getByLabel("Reason").fill("Example");
    await page.getByLabel("Query").fill("Video");
    await page.getByRole("button", { name: "Selected item" }).tap();
    await page.getByLabel("Title").fill("Video title");
    expect(
      (await page.getByLabel("Reason").boundingBox())!.width,
    ).toBeGreaterThan(200);
  }
});

test("large secondary dialogs reset desktop offsets and allow reaching the bottom on short screens", async ({
  page,
}) => {
  const dialogs = [
    ["ytve-face-selection-dialog", 896],
    ["ytcp-permissions-migration-dialog", 704],
    ["ytmus-creation-usage-terms-dialog", 768],
    ["ytpp-signup-contract-dialog", 896],
    ["ytsp-tier-dialog", 960],
    ["ytsp-offer-dialog", 960],
    ["ytgn-editor-dialog", 896],
    ["ytpp-self-certification-questionnaire-dialog", 960],
    ["yttou-policy-training-dialog", 960],
  ];
  await studio(
    page,
    dialogs
      .map(
        ([host, width]) => `
    <${host}><ytcp-dialog id="dialog" class="${host}">
      <tp-yt-paper-dialog id="dialog" class="ytcp-dialog" style="min-width:${width}px;max-width:${width}px;height:740px;top:200px;left:130px">
        <div class="header ytcp-dialog">Title</div>
        <div class="content ytcp-dialog"><div class="ytcp-dialog-slot-content ${host}" slot="content">
          <div style="height:1200px">Body</div></div></div>
        <div class="footer ytcp-dialog"><button>Done</button></div>
      </tp-yt-paper-dialog>
    </ytcp-dialog></${host}>`,
      )
      .join(""),
    modules,
  );
  for (const [width, height] of [
    [320, 568],
    [768, 1024],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    // Wait for the visual viewport resize listener, including after rotation.
    await expect
      .poll(() =>
        page.locator("tp-yt-paper-dialog").evaluateAll((dialogs) =>
          dialogs.flatMap((dialog) => {
            const rect = dialog.getBoundingClientRect();
            const button = dialog
              .querySelector("button")!
              .getBoundingClientRect();
            return rect.x < -1 ||
              rect.y < -1 ||
              rect.right > innerWidth + 1 ||
              rect.bottom > innerHeight + 1 ||
              rect.width < 300 ||
              button.bottom > innerHeight + 1 ||
              button.right > innerWidth + 1
              ? [
                  [
                    dialog.parentElement!.className,
                    rect.x,
                    rect.y,
                    rect.width,
                    rect.height,
                    button.bottom,
                  ],
                ]
              : [];
          }),
        ),
      )
      .toEqual([]);
  }
});

test("live highlight timeline and partner workflows fit, while the media kit PDF retains its own dimensions", async ({
  page,
}) => {
  await studio(
    page,
    `
    <ytls-live-highlight-editor-renderer>
      <div id="preview-player" class="ytls-live-highlight-editor-renderer"></div>
      <ytls-input-time-range-renderer>
        <div id="scroll-area" class="ytls-input-time-range-renderer">
          <div id="timeline" class="ytls-input-time-range-renderer"></div>
        </div>
      </ytls-input-time-range-renderer>
    </ytls-live-highlight-editor-renderer>
    <yttou-ato-cleanup-dialog><yttou-ato-cleanup-summary-table>Items</yttou-ato-cleanup-summary-table></yttou-ato-cleanup-dialog>
    <yttou-policy-training-question-renderer><div class="question-container yttou-policy-training-question-renderer">Question</div></yttou-policy-training-question-renderer>
    <ytcms-immersive-launcher><ytcp-modal-dialog><div class="ytcp-modal-dialog" style-target="immersive-container">Claims</div></ytcp-modal-dialog></ytcms-immersive-launcher>
    <ytpp-self-certification-questionnaire>
      <div class="notifications ytpp-self-certification-questionnaire">Status</div>
      <ytpp-self-certification-question class="ytpp-self-certification-questionnaire">Question</ytpp-self-certification-question>
    </ytpp-self-certification-questionnaire>
    <yta-media-kit-dialog><div class="content yta-media-kit-dialog">
      <div class="layout horizontal yta-media-kit-dialog"><div class="left-section yta-media-kit-dialog">Analytics</div>
        <div class="right-section yta-media-kit-dialog">Details</div></div>
    </div></yta-media-kit-dialog>`,
    modules,
  );
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 720 });
    await fit(
      page,
      "body,.ytcp-modal-dialog,.content.yta-media-kit-dialog,.horizontal.yta-media-kit-dialog,ytls-input-time-range-renderer",
    );
    const timeline = (await page.locator("#timeline").boundingBox())!;
    expect(timeline.width).toBeGreaterThan(250);
    expect(timeline.x + timeline.width).toBeLessThanOrEqual(width);
  }
  await page
    .locator("yta-media-kit-dialog")
    .evaluate((el) => el.setAttribute("display-mode", "PDF"));
  await expect(page.locator(".right-section")).toHaveCSS("width", /252/);
});
