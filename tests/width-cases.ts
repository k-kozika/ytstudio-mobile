import { extra } from "./fixture.ts";

export const sizes = [320, 390, 768, 1024];
export const modules = [
  "dialogs",
  extra,
  "video_list",
  "channel_copyright",
  "cms",
  "extensions",
];
export const cases = new Map<string, string>();
function probe(name: string, markup: string) {
  cases.set(name, markup);
}

function child(host: string, selector: string, element = "div") {
  const id = selector.startsWith("#") ? 'id="' + selector.slice(1) + '"' : "";
  const cls = selector.startsWith(".") ? selector.slice(1) + " " : "";
  probe(
    host + " " + selector,
    `<${host}><${element} data-size ${id} class="${cls}${host}">A</${element}></${host}>`,
  );
}

function paper(host: string, id: string, body = "A") {
  const mark = body.includes("data-size") ? "" : "data-size";
  probe(
    host,
    `<${host}><tp-yt-paper-dialog ${mark} id="${id}" class="${host}">${body}</tp-yt-paper-dialog></${host}>`,
  );
}

// Use the projected content structure for the copyright dialog, including
// the inline limits normally applied by Studio on open.
function dialog(host: string, min: number, max: number, body: string) {
  return `<${host}><ytcp-dialog scrollable id="dialog" class="${host}">
    <tp-yt-paper-dialog id="dialog" class="ytcp-dialog" style="min-width:${min}px;max-width:${max}px">
      <div class="content ytcp-dialog">
        <div slot="content" no-padding class="ytcp-dialog-slot-content ${host}">${body}</div>
      </div>
    </tp-yt-paper-dialog></ytcp-dialog></${host}>`;
}

probe(
  "ytcr-editing-tool-dialog",
  dialog(
    "ytcr-editing-tool-dialog",
    576,
    576,
    `<ytcr-claim-tool-edit-preview><div class="container ytcr-claim-tool-edit-preview">
    <ytcr-preview data-size class="ytcr-claim-tool-edit-preview">A</ytcr-preview>
  </div></ytcr-claim-tool-edit-preview>`,
  ),
);
probe(
  "ytcr-likeness-actions-dialog",
  dialog(
    "ytcr-likeness-actions-dialog",
    512,
    960,
    '<div class="carousel-wrapper ytcr-likeness-actions-dialog" data-size>A</div>',
  ),
);
child("ytcr-likeness-match-details-flow-step", "#face-match-segments");
child("ytcr-protection-settings", ".checkbox-container");
child("ytcr-overview-flow-step", "#signature", "ytcp-form-textarea");
probe(
  "ytcr-counter-select-videos-flow-step",
  `<ytcr-counter-select-videos-flow-step><div class="content ytcr-counter-select-videos-flow-step">
    <div class="left-column ytcr-counter-select-videos-flow-step" data-size>A</div>
    <div class="right-column ytcr-counter-select-videos-flow-step">B</div>
  </div></ytcr-counter-select-videos-flow-step>`,
);
probe(
  "ytcr-video-home-section",
  dialog(
    "ytcr-video-home-dialog",
    960,
    960,
    '<ytcr-video-home-section data-size><div class="summary-section">A</div></ytcr-video-home-section>',
  ),
);
probe(
  "ytcr-dispute-rationale-flow-step .rationale",
  `<ytcr-dispute-rationale-flow-step>
    <div data-size class="rationale ytcr-dispute-rationale-flow-step"><ytcp-form-textarea></ytcp-form-textarea></div>
    <div class="info-container ytcr-dispute-rationale-flow-step">A</div>
  </ytcr-dispute-rationale-flow-step>`,
);
child("ytcr-appeal-rationale-flow-step", ".signature-container");
child("ytcr-counter-rationale-flow-step", ".terms");
child("ytcr-dispute-type-flow-step", ".matched-content");
probe(
  ".ytcpInboxItemHost",
  `<ytcp-inbox><ytcp-inbox-item data-size data-grid class="ytcpInboxItemHost">
    <a class="ytcpInboxItemContentWrapper"><div class="ytcpInboxItemInboxItemContainer">A</div></a>
    <button>…</button>
  </ytcp-inbox-item></ytcp-inbox>`,
);
for (const side of ["Left", "Right"]) {
  probe(
    ".YtaGroupEntityPicker" + side + "Column",
    `<yta-group-entity-picker class="YtaGroupEntityPickerHost">
      <div ${side === "Left" ? "data-size" : ""} class="YtaGroupEntityPickerLeftColumn layout vertical">A</div>
      <div ${side === "Right" ? "data-size" : ""} class="YtaGroupEntityPickerRightColumn">B</div>
    </yta-group-entity-picker>`,
  );
}
child("yta-media-kit-dialog", ".content");
child("yta-explore-subscribers", "#main-area");
probe(
  "ytcp-scoped-multiselection-dialog-content",
  `<ytcp-filter-dialog><tp-yt-paper-dialog id="dialog" class="ytcp-filter-dialog">
    <form id="contentsForm" class="contents ytcp-filter-dialog">
      <ytcp-scoped-multiselection-dialog-content style="width:512px" data-size>A</ytcp-scoped-multiselection-dialog-content>
    </form>
  </tp-yt-paper-dialog></ytcp-filter-dialog>`,
);
probe(
  ".ytcpCreatorExperimentCreateDialogDialogContent",
  `<div class="ytcpCreatorExperimentCreateDialogDialogBody">
    <div data-size class="ytcpCreatorExperimentCreateDialogDialogContent">A</div>
    <div class="ytcpCreatorExperimentCreateDialogSidePanel">B</div>
  </div>`,
);
child("ytcp-multi-entity-picker", "#left-column");
paper("ytcp-video-list-cell-video-edit-dialog", "dialog");
paper("ytcp-video-visibility-edit-popup", "dialog");
paper("ytcp-playlist-pick-dialog", "inner-dialog");
paper("ytve-channel-pick-dialog", "inner-dialog");
paper(
  "ytve-link-icon-pick-dialog",
  "inner-dialog",
  '<div data-size class="cards ytve-link-icon-pick-dialog">A</div>',
);
probe(
  "ytcp-video-pick-dialog",
  '<ytcp-video-pick-dialog><ytcp-dialog id="inner-dialog" class="ytcp-video-pick-dialog" data-size>A</ytcp-dialog></ytcp-video-pick-dialog>',
);
probe(
  "ytcp-uploads-dialog #content-wrapper",
  `<ytcp-uploads-dialog><ytcp-uploads-checks><ytcp-uploads-check-status>
    <div id="content-wrapper" class="ytcp-uploads-check-status" data-size>A</div>
  </ytcp-uploads-check-status></ytcp-uploads-checks></ytcp-uploads-dialog>`,
);
child("ytcp-playlist-metadata-editor", ".left-col");
probe(
  ".ytcpPlaylistMetadataEditorLeftCol",
  `<ytcp-playlist-metadata-editor class="ytcpPlaylistMetadataEditorHost">
    <div data-size class="ytcpPlaylistMetadataEditorLeftCol">A</div>
  </ytcp-playlist-metadata-editor>`,
);
child("ytgn-metadata-editor", "#metadata-editor-wrapper");
child("ytcp-rss-ingestion-dialog", ".widget-content");
child("ytcp-rss-welcome-dialog", ".input");
child("ytcp-banner-editor", ".warning");
probe(
  "ytcp-hashtag-suggestion",
  "<ytcp-hashtag-suggestion data-size>A</ytcp-hashtag-suggestion>",
);
probe(
  "PAthumbnail_p13n_results",
  `<ytcp-engagement-panel-section-list-renderer data-size identifier-tag="PAthumbnail_p13n_results">
    A
  </ytcp-engagement-panel-section-list-renderer>`,
);
child("ytcp-playlist-video-section-content", "#footer");
child("ytpp-self-certification-questionnaire", ".notifications");
child("ytpp-signup-step", ".main");
child("ytpp-watch-page-ads-section", "ytcp-card", "ytcp-card");
child("ytls-stream-endscreen-renderer", "#endscreen-container");
for (const suffix of [
  "duplicate-broadcast",
  "ingestion-management",
  "ingestion-setup",
  "live-highlight-editor",
  "input-time-range",
  "confirm-broadcast-setup",
]) {
  const tag = "ytls-" + suffix + "-renderer";
  probe(tag, `<${tag} data-size>A</${tag}>`);
}
for (const cls of [
  "ytgnLanguageDialogMetadataSection",
  "ytgnLanguageDialogRow",
  "ytlsWebcamOverflowMenuPopover",
  "ytlsWebcamLobbySettingsColumn",
  "ytlsLobbyStreamSettingsHost",
  "ytcpCommentRendererModerationReasonTooltipContent",
  "ytcpImageEditorDialogCanvasParent",
  "ytciFeedPromptBoxHost",
  "ytciPitchDialogPitchPoint",
  "ytciFeedStyleSwitcherPopupContainer",
  "ytcpMiniAppCommentModerationSettingsLeftWrapper",
  "ytshoppingProductPickerSearchResults",
  "ytcpYtfbBcxOfferStatusCardCard",
  "ytfbDashboardComponentFullWidthRow",
  "ytcmsClaimIssueHistoryClaimHistoryContainerSideBySide",
]) {
  probe("." + cls, `<div data-size class="${cls}">A</div>`);
}

export const markup = [...cases.values()]
  .map((html) => `<section data-case>${html}</section>`)
  .join("");

export async function measureWidths() {
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
  return [...document.querySelectorAll("[data-case]")].map((root, i) => {
    const el = root.querySelector("[data-size]");
    if (!el?.getClientRects().length)
      throw new Error("No layout box for probe " + (i + 1));
    // Grid tracks can overflow their container. For input columns the
    // available border box matters, even when their text spills out.
    return Math.round(
      el.hasAttribute("data-grid")
        ? el.scrollWidth
        : el.getBoundingClientRect().width,
    );
  });
}
