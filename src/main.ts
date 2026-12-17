import css from "./style.css?inline";
import { mountControls } from "./controls";
import { listenForTouch } from "./touch";

function viewport(head: HTMLHeadElement) {
  const content = "width=device-width, initial-scale=1, viewport-fit=cover";
  function ensureViewport() {
    const tags = head.querySelectorAll<HTMLMetaElement>(
      'meta[name="viewport" i]',
    );
    let meta = tags[0];
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "viewport";
      head.append(meta);
    }
    if (meta.content !== content) meta.content = content;
    // The removal request dialog resets this same tag to width=980 on close.
    changes.observe(meta, { attributeFilter: ['content'] })
    tags.forEach((tag, index) => {
      if (index) tag.remove();
    });
  }
  // The parser and late page modules can insert their own viewport tags.
  const changes = new MutationObserver((records) => {
    if (
      records.some(
        (record) =>
          record.type === 'attributes' ||
          [...record.addedNodes, ...record.removedNodes].some(
            (node) =>
              node instanceof HTMLMetaElement &&
              node.name.toLowerCase() === 'viewport',
          ),
      )
    )
      ensureViewport();
  });
  changes.observe(head, { childList: true });
  ensureViewport();
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", ensureViewport, {
      once: true,
    });
}

function start(head: HTMLHeadElement) {
  const root = document.documentElement;
  if (root.hasAttribute("data-ysm")) return;
  root.setAttribute("data-ysm", "");
  viewport(head);
  const style = document.createElement("style");
  style.id = "ysm-style";
  style.textContent = css;
  head.append(style);

  // Keep the page zoomable. A pinch must not cause the layout to chase the zoom.
  const vv = window.visualViewport;
  let frame = 0;
  const measure = () => {
    frame = 0;
    if (vv && vv.scale !== 1) return;
    const height = Math.round(vv?.height ?? innerHeight);
    root.style.setProperty("--ysm-height", height + "px");
    root.style.setProperty("--ysm-top", (vv?.offsetTop ?? 0) + "px");
    const field = document.activeElement;
    if (
      height < innerHeight - 80 &&
      field instanceof HTMLElement &&
      field.matches("input,textarea,[contenteditable=true]")
    ) {
      const box = field.getBoundingClientRect();
      const top = vv?.offsetTop ?? 0;
      if (
        box.height < height / 2 &&
        (box.bottom > height + top - 48 || box.top < top + 48)
      )
        field.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };
  const resize = () => {
    frame ||= requestAnimationFrame(measure);
  };
  measure();
  vv?.addEventListener("resize", resize);
  vv?.addEventListener("scroll", resize);
  window.addEventListener("resize", resize);
  window.addEventListener("pageshow", resize);
  mountControls();
  listenForTouch();
}

if (window.top === window && location.hostname === "studio.youtube.com") {
  if (document.head) start(document.head);
  else {
    const parser = new MutationObserver(() => {
      if (!document.head) return;
      parser.disconnect();
      start(document.head);
    });
    parser.observe(document, { childList: true, subtree: true });
  }
}
