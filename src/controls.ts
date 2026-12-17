import { getMessages } from "./messages";
import { activateReportControl, mountReportActions } from "./reports";

const phone = matchMedia("(max-width: 759px)");
const compact = matchMedia("(max-width: 1023px)");
const compactReports = matchMedia("(max-width: 1119px)");
const touch = matchMedia("(any-pointer: coarse)");

// Studio ignores collapse requests during the drawer's width transition.
// A route can already be active behind it when the opening animation ends.
function closeAfterSelection(event: Event) {
  const drawer = event.target;
  if (
    !compact.matches ||
    !(drawer instanceof Element) ||
    !drawer.matches(
      "ytcp-navigation-drawer#nav-drawer[animating-nav]:not([collapsed-nav])",
    )
  )
    return;
  const done = new MutationObserver(() => {
    if (drawer.hasAttribute("animating-nav")) return;
    done.disconnect();
    // Studio clears its transition lock in the next animation frame.
    requestAnimationFrame(() => {
      if (
        !compact.matches ||
        !drawer.isConnected ||
        drawer.matches("[collapsed-nav],[animating-nav]")
      )
        return;
      drawer.dispatchEvent(
        new CustomEvent("nav-update-collapse-state", {
          bubbles: true,
          composed: true,
          detail: true,
        }),
      );
    });
  });
  done.observe(drawer, { attributeFilter: ["animating-nav"] });
}

function toggle(
  host: HTMLElement,
  key: string,
  text: string,
  target: HTMLElement,
  placement: "before" | "after" | "append",
  initial = false,
) {
  const attr = "data-ysm-" + key;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ysm-toggle ysm-" + key;
  button.textContent = text;
  const change = (open: boolean) => {
    host.toggleAttribute(attr, open);
    button.setAttribute("aria-expanded", String(open));
  };
  change(initial);
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    change(!host.hasAttribute(attr));
  });
  target[placement](button);
  return button;
}

const headerLayouts = new WeakMap<HTMLElement, () => void>();

function header(bar: HTMLElement) {
  const layout = headerLayouts.get(bar);
  if (layout) return layout();
  const icons = bar.querySelector<HTMLElement>(".ytcpAppHeaderIconsSection");
  if (!icons) return;
  const messages = getMessages();
  const more = toggle(bar, "more", "•••", icons, "after");
  more.setAttribute("aria-label", messages.moreActions);
  const close = document.createElement("button");
  close.className = "ysm-close-search";
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", messages.closeSearch);
  icons.after(close);
  function measure() {
    const room = bar.querySelector<HTMLElement>(".ytcpAppHeaderRightSection");
    const row = room?.querySelector<HTMLElement>(
      ".ytcpAppHeaderRightSectionContent",
    );
    if (!room || !row || !bar.isConnected) return;
    if (!row.contains(more)) {
      const group = row.querySelector(".ytcpAppHeaderIconsSection");
      if (!group) return;
      group.after(close, more);
    }
    // Compare the natural row width with the actual remaining space. The set
    // of buttons depends on channel eligibility, UI language and late loading.
    bar.removeAttribute("data-ysm-overflow");
    if (
      !compact.matches ||
      !room.clientWidth ||
      row.offsetWidth <= room.clientWidth
    ) {
      bar.removeAttribute("data-ysm-more");
      more.setAttribute("aria-expanded", "false");
      return;
    }
    const actions = row.querySelectorAll<HTMLElement>(
      ".ytcpAppHeaderIconsSection > :not(.ytcpAppHeaderSearchIcon),.ytcpAppHeaderCreatorChatTriggerTextButton",
    );
    const visible = Array.from(actions).filter((el) => el.offsetWidth > 0);
    if (!visible.length) return;
    const limit = bar.clientWidth - 24;
    let x = 0,
      y = 0,
      line = 0,
      width = 0;
    for (const el of visible.reverse()) {
      const w = Math.max(44, el.offsetWidth);
      if (x && x + w > limit) {
        y += line;
        x = line = 0;
      }
      el.setAttribute("data-ysm-extra", "");
      el.style.setProperty("--ysm-menu-x", 12 + x + "px");
      el.style.setProperty("--ysm-menu-y", 8 + y + "px");
      x += w;
      width = Math.max(width, x);
      line = Math.max(line, 44, el.offsetHeight);
    }
    bar.style.setProperty("--ysm-menu-width", width + 16 + "px");
    bar.style.setProperty("--ysm-menu-height", y + line + 12 + "px");
    bar.setAttribute("data-ysm-overflow", "");
  }
  headerLayouts.set(bar, measure);
  const resize = new ResizeObserver(measure);
  resize.observe(bar);
  if (icons.parentElement) resize.observe(icons.parentElement);
  measure();
  document.fonts.ready.then(measure);
  // Studio clears its focus class when a result opens (including Enter
  // and SPA navigation). The input can blur earlier, during pointerdown on
  // a result, so hiding on blur would remove the target before click.
  const searchState = new MutationObserver((records) => {
    const search = records[0]?.target;
    if (
      search instanceof Element &&
      !search.matches(".focused,.ytcpAppOmnisearchFocused") &&
      records.some((record) =>
        record.oldValue
          ?.split(/\s+/)
          .some(
            (name) => name === "focused" || name === "ytcpAppOmnisearchFocused",
          ),
      )
    ) {
      bar.removeAttribute("data-ysm-search");
      searchState.disconnect();
    }
  });
  const reset = () => {
    searchState.disconnect();
    bar.removeAttribute("data-ysm-search");
    bar.removeAttribute("data-ysm-more");
    more.setAttribute("aria-expanded", "false");
  };
  const dismiss = () => {
    const search = bar.hasAttribute("data-ysm-search");
    reset();
    if (search)
      bar.querySelector<HTMLElement>(".ytcpAppHeaderSearchIcon")?.focus();
    else more.focus();
  };
  close.addEventListener("click", dismiss);
  bar.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest(".ysm-more,.ysm-close-search,ytcp-omnisearch")
      )
        return;
      if (compact.matches && target.closest(".ytcpAppHeaderSearchIcon")) {
        reset();
        bar.setAttribute("data-ysm-search", "");
        bar.querySelector<HTMLInputElement>("ytcp-omnisearch input")?.focus();
      } else if (
        !target.closest(
          ".ytcpAppHeaderIconsSection,.ytcpAppHeaderCreatorChatTriggerTextButton",
        )
      )
        reset();
    },
    true,
  );
  bar.addEventListener("focusin", (e) => {
    if (!compact.matches || !(e.target instanceof Element)) return;
    const search = e.target.closest("ytcp-omnisearch");
    if (!search) return;
    bar.setAttribute("data-ysm-search", "");
    searchState.observe(search, {
      attributeFilter: ["class"],
      attributeOldValue: true,
    });
  });
  bar.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.matches("[data-ysm-more],[data-ysm-search]"))
      dismiss();
  });
}

function columnHeadings(table: Element) {
  return Array.from(
    table.querySelectorAll<HTMLElement>("ytcp-table-header .cell-header"),
  );
}

function labelCells(container: HTMLElement, headings: HTMLElement[]) {
  const cells = container.querySelectorAll<HTMLElement>(":scope > .cell-body");
  cells.forEach((cell, i) => {
    const column = Array.from(cell.classList).find((name) =>
      name.startsWith("tablecell-"),
    );
    const heading =
      column && headings.find((el) => el.classList.contains(column));
    const source = heading || headings[i];
    const text = (
      source?.querySelector(".header-name") || source
    )?.textContent?.trim();
    if (text && cell.dataset.ysmLabel !== text) cell.dataset.ysmLabel = text;
  });
}

const lists =
  "ytgn-channel-translations-list,ytgn-video-translations-list,ytcr-management-page,ytcp-post-section-content";
function listRows(table: HTMLElement) {
  if (
    !(table.matches("ytcp-post-section-content") ? compactReports : compact)
      .matches
  )
    return;
  const headers = new Map<Element, HTMLElement[]>();
  for (const row of table.querySelectorAll<HTMLElement>(
    "#row-container,.ytcpPostRowRowContainer",
  )) {
    const group =
      row.closest(
        "ytcr-history-table,ytcc-discovered-tab,ytcc-archive-table,ytcc-message-table",
      ) || table;
    const headings = headers.get(group) ?? columnHeadings(group);
    headers.set(group, headings);
    labelCells(row, headings);
  }
}

function row(container: HTMLElement) {
  if (!phone.matches) return;
  const video = container.closest("ytcp-video-row");
  const table = video?.closest(
    "ytcp-video-section-content,.ytcpVideoSectionContentHost",
  );
  if (
    !table ||
    !container.querySelector(
      "ytcp-video-list-cell-video,ytcp-video-list-cell-reel-video",
    )
  )
    return;
  labelCells(container, columnHeadings(table));
  if (container.querySelector(".ysm-details")) return;
  const details = toggle(
    container,
    "details",
    getMessages().detailsAndActions,
    container,
    "append",
  );
  container.setAttribute("data-ysm-card", "");
  details.addEventListener("click", () => {
    const open = container.hasAttribute("data-ysm-details");
    // Studio creates the inline links only after the first mouseover.
    container.dispatchEvent(
      new MouseEvent(open ? "mouseover" : "mouseleave", { bubbles: open }),
    );
  });
}

function editor(panels: HTMLElement) {
  const host = panels.closest<HTMLElement>("ytve-editor");
  const panel = panels.querySelector<HTMLElement>("#panel-container");
  if (!host || !panel || host.querySelector(".ysm-options")) return;
  const tools = document.createElement("div");
  tools.className = "ysm-tools";
  panels.after(tools);
  const messages = getMessages();
  const captions =
    !!host.closest("ytve-captions-editor-modal") ||
    !!panel.querySelector("ytve-captions-editor-options-panel");
  const button = toggle(
    host,
    "options",
    captions ? messages.editSubtitles : messages.toolsAndSettings,
    tools,
    "append",
    captions && !!host.closest("ytve-captions-editor-modal"),
  );
  for (const previous of [true, false]) {
    const step = document.createElement("button");
    step.type = "button";
    step.className = "ysm-step";
    step.textContent = previous ? "‹" : "›";
    step.setAttribute(
      "aria-label",
      previous ? messages.stepBack : messages.stepForward,
    );
    step.addEventListener("click", () => {
      if (!host.querySelector("ytve-keyboard-shortcuts")) return;
      step.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: previous ? "," : ".",
          code: previous ? "Comma" : "Period",
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    tools.append(step);
  }
  // A newly selected tool can replace the panel while keeping the same editor.
  button.addEventListener("click", () =>
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
    }),
  );
}

function preview(side: HTMLElement) {
  if (
    side.previousElementSibling?.matches(".ysm-preview") &&
    mountedSides.has(side)
  )
    return;
  side.parentElement?.querySelector(":scope > .ysm-preview")?.remove();
  mountedSides.add(side);
  toggle(
    side,
    "preview",
    getMessages().previewAndVisibility,
    side,
    "before",
    true,
  );
}
const mountedSides = new WeakSet<HTMLElement>();

function sidebar(el: HTMLElement) {
  if (!compactReports.matches || !el.getClientRects().length) return;
  const page = el.closest<HTMLElement>("yta-explore-page");
  const button = page?.querySelector<HTMLElement>("#collapse-expand-icon");
  if (!page || !button) return;
  if (!el.hasAttribute("data-ysm-visited")) {
    el.setAttribute("data-ysm-visited", "");
    if (!el.hasAttribute("hide-sidebar")) activateReportControl(button);
  }
  if (el.querySelector("yta-explore-sidebar")) mountReportActions(page, el);
}

function reportDialog(dialog: HTMLElement) {
  if (!compactReports.matches) return;
  if (
    dialog.getAttribute("role") === "dialog" &&
    !dialog.hasAttribute("aria-modal")
  ) {
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("data-ysm-modal", "");
  }
  // These menus normally rely on clicking outside. The phone layout
  // leaves little or no margin, so expose paper-dialog's dismiss action.
  const messages = getMessages();
  const title = dialog.closest("yta-explore-mega-metric-menu")
    ? messages.metrics
    : dialog.closest("ytcp-text-menu#top-nav-menu")
      ? messages.reports
      : dialog.closest("yta-explore-entity-picker")
        ? messages.reportSource
        : "";
  if (
    !title ||
    dialog.querySelector("[dialog-dismiss],#close-button,.ysm-picker-header")
  )
    return;
  const header = document.createElement("div");
  header.className = "ysm-picker-header";
  header.textContent = title;
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", messages.close);
  close.textContent = "×";
  close.setAttribute("dialog-dismiss", "");
  header.append(close);
  dialog.prepend(header);
}

const widgets: [string, (el: HTMLElement) => void][] = [
  [lists, listRows],
  ["header.ytcpAppHeaderHeader", header],
  ["ytcp-video-row #row-container", row],
  ["ytcp-video-metadata-editor-sidepanel", preview],
  ["ytve-editor #panels", editor],
  ["yta-explore-page #sidebar-container", sidebar],
  [
    ":is(yta-explore-column-picker-dialog,yta-explore-mega-metric-menu,yta-explore-comparison-picker-dialog," +
      "yta-explore-content-picker-dialog,yta-explore-entity-picker,ytcp-text-menu#top-nav-menu.yta-explore-page)" +
      " tp-yt-paper-dialog#dialog",
    reportDialog,
  ],
];
const selector = widgets.map(([query]) => query).join(",");
const cropContainers =
  ":is(ytcp-banner-editor,ytcp-profile-image-editor,ytcp-video-watermark-image-editor) #canvas-container,.ytcpImageEditorDialogCanvasContainer";

export function mountControls() {
  document.addEventListener("menu-link-tap", closeAfterSelection, true);
  // Scale the whole editing surface, including Studio's absolutely
  // positioned crop handles. Never change the underlying bitmap size.
  const crops = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const canvas = target.querySelector("canvas");
      const parent = canvas?.parentElement;
      if (!canvas?.width || !parent || !contentRect.width) continue;
      const zoom = String(Math.min(1, contentRect.width / canvas.width));
      if (parent.style.getPropertyValue("--ysm-crop-zoom") === zoom) continue;
      // Applying zoom also changes the observed container's height in WebKit.
      requestAnimationFrame(() => {
        parent.style.setProperty("--ysm-bitmap-width", canvas.width + "px");
        parent.style.setProperty("--ysm-crop-zoom", zoom);
      });
    }
  });
  const pending = new Set<HTMLElement>();
  const sizes = new WeakMap<Element, number>();
  let redraw = 0;
  const charts = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const width = Math.round(contentRect.width);
      if (width && sizes.get(target) !== width && compactReports.matches) {
        if (target.matches("yta-explore-page")) {
          const panel = target.querySelector<HTMLElement>("#sidebar-container");
          if (panel) queue(panel);
        }
        redraw ||= requestAnimationFrame(() => {
          redraw = 0;
          window.dispatchEvent(new Event("resize"));
        });
      }
      sizes.set(target, width);
    }
  });
  const graphs =
    "yta-screen, yta-explore-page, ytve-editor, ytls-input-time-range-renderer";
  const measured = graphs + "," + cropContainers;
  let frame = 0;
  const run = () => {
    frame = 0;
    for (const node of pending) {
      if (!node.isConnected) continue;
      const widget = widgets.find(([query]) => node.matches(query));
      if (widget) widget[1](node);
    }
    pending.clear();
  };
  function queue(node: HTMLElement) {
    pending.add(node);
    frame ||= requestAnimationFrame(run);
  }
  function scan(node: Element, removed = false) {
    const match = (el: Element) => {
      if (el.matches(cropContainers)) {
        if (removed) crops.unobserve(el);
        else crops.observe(el);
      }
      if (el.matches(graphs)) {
        if (removed) charts.unobserve(el);
        else charts.observe(el);
      }
      if (!removed && el instanceof HTMLElement && el.matches(selector))
        queue(el);
    };
    match(node);
    if (node.childElementCount)
      node
        .querySelectorAll(removed ? measured : selector + "," + measured)
        .forEach(match);
  }
  const changes = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.removedNodes) {
        if (!(node instanceof HTMLElement) || node.isConnected) continue;
        scan(node, true);
        if (record.target instanceof Element) {
          const bar = record.target.closest<HTMLElement>(
            "header.ytcpAppHeaderHeader",
          );
          if (bar) queue(bar);
        }
        if (
          node.matches("ytcp-video-metadata-editor-sidepanel") &&
          record.target instanceof Element &&
          !record.target.querySelector("ytcp-video-metadata-editor-sidepanel")
        ) {
          record.target.querySelector(":scope > .ysm-preview")?.remove();
        }
      }
      for (const node of record.addedNodes) {
        if (
          !(node instanceof HTMLElement) ||
          node.classList.contains("ysm-toggle")
        )
          continue;
        if (!node.isConnected) continue;
        scan(node);
        // Some custom elements connect before their children are stamped.
        const host = node.parentElement?.closest<HTMLElement>(selector);
        if (host) queue(host);
        if (node.matches("ytcp-table-header,.cell-header"))
          node
            .closest("ytcp-video-section-content")
            ?.querySelectorAll<HTMLElement>("ytcp-video-row #row-container")
            .forEach(queue);
      }
    }
  });
  const refresh = () => {
    const root = document.documentElement;
    if (!compactReports.matches)
      root.querySelectorAll("[data-ysm-modal]").forEach((dialog) => {
        dialog.removeAttribute("aria-modal");
        dialog.removeAttribute("data-ysm-modal");
      });
    if (!compact.matches) {
      const bar = root.querySelector("header.ytcpAppHeaderHeader");
      bar?.removeAttribute("data-ysm-more");
      bar?.removeAttribute("data-ysm-search");
      bar?.querySelector(".ysm-more")?.setAttribute("aria-expanded", "false");
    }
    if (compactReports.matches || touch.matches) {
      scan(root);
      changes.observe(root, { subtree: true, childList: true });
    } else {
      changes.disconnect();
      charts.disconnect();
      crops.disconnect();
    }
    if (!phone.matches)
      document.querySelectorAll("[data-ysm-details]").forEach((el) => {
        el.removeAttribute("data-ysm-details");
        el.querySelector(".ysm-details")?.setAttribute(
          "aria-expanded",
          "false",
        );
      });
  };
  for (const query of [phone, compact, compactReports, touch])
    query.addEventListener("change", refresh);
  document.addEventListener(
    "pointerdown",
    (event) => {
      const el = event.target;
      if (!(el instanceof Element)) return;
      const bar = document.querySelector(
        "header[data-ysm-more],header[data-ysm-search]",
      );
      if (bar && !bar.contains(el)) {
        bar.removeAttribute("data-ysm-more");
        bar.removeAttribute("data-ysm-search");
        bar.querySelector(".ysm-more")?.setAttribute("aria-expanded", "false");
      }
      if (event.pointerType === "touch") {
        const item = el.closest(
          "ytcp-comment #row-container,ytcp-video-row #row-container",
        );
        if (
          item &&
          !(phone.matches && item.matches("[data-ysm-card]")) &&
          !el.closest("a,button,input,textarea,[role=button]")
        )
          item.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      }
    },
    true,
  );
  refresh();
}
