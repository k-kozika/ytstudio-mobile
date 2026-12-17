const charts = [
  "yta-line-chart-base",
  "yta-bar-chart-base",
  "yta-donut-chart-base",
  "yta-realtime-chart",
  "yta-cumulative-subscribers-chart",
  "yta-explore-scatterplot",
  "yta-audience-online-chart",
  "yta-explore-timeline",
  "yta-chart-with-player",
  "yta-explore-chart-with-player",
].join(",");
const crop =
  ':is(ytcp-banner-editor,ytcp-profile-image-editor,ytcp-video-watermark-image-editor,.ytcpImageEditorDialogCanvasParent) :is(canvas,[id$="-corner"],.ytcpImageEditorDialogDrag)';
const handle =
  ':is(ytcp-shelves-section,ytcp-multi-entry-list,ytcp-channel-links) :is([class*="drag-handle"],[class*="DragHandle"],[icon$="drag_handle"])';
const rows =
  ".shelf-element,.ytcpShelvesSectionShelf,.row.ytcp-multi-entry-list,.YtcpChannelLinksLinkItem,[draggable=true]";

type Point = Pick<PointerEvent, "clientX" | "clientY">;
// Studio subtracts canvas.getBoundingClientRect() from page coordinates,
// then compares against bitmap pixels. Undo just our crop surface zoom.
function bitmapPoint(node: Element, at: Point) {
  const canvas =
    node instanceof HTMLCanvasElement
      ? node
      : node.parentElement?.querySelector("canvas");
  if (
    !canvas ||
    !canvas.parentElement?.style.getPropertyValue("--ysm-crop-zoom")
  )
    return at;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height || Math.abs(rect.width - canvas.width) < 0.5)
    return at;
  return {
    clientX:
      rect.left +
      ((at.clientX - rect.left) * canvas.width) / rect.width -
      window.scrollX,
    clientY:
      rect.top +
      ((at.clientY - rect.top) * canvas.height) / rect.height -
      window.scrollY,
  };
}

function mouse(node: Element, type: string, p: Point, buttons = 0) {
  node.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      composed: true,
      cancelable: true,
      view: window,
      clientX: p.clientX,
      clientY: p.clientY,
      buttons,
    }),
  );
}

function drag(
  node: Element,
  name: string,
  p: Point,
  dataTransfer: DataTransfer | null,
) {
  return node.dispatchEvent(
    new DragEvent(name, {
      bubbles: true,
      composed: true,
      cancelable: true,
      clientX: p.clientX,
      clientY: p.clientY,
      dataTransfer,
    }),
  );
}

function reorder(grip: Element, start: PointerEvent) {
  mouse(grip, "mousedown", start, 1);
  const source = grip.closest(rows);
  const group = source?.closest(
    "ytcp-shelves-section,ytcp-multi-entry-list,ytcp-channel-links",
  );
  if (
    !source ||
    !group ||
    source.closest("[disabled],[aria-disabled=true]") ||
    typeof DragEvent !== "function" ||
    !source.matches("[draggable=true]")
  ) {
    mouse(grip, "mouseup", start);
    return;
  }
  const transfer =
    typeof DataTransfer === "function" ? new DataTransfer() : null;
  let over: Element | undefined;
  let started = false;
  return (e: PointerEvent, end: boolean, cancel: boolean) => {
    if (!end) {
      if (!started && Math.abs(e.clientY - start.clientY) < 5) return;
      if (!started) started = drag(source, "dragstart", start, transfer);
      if (!started) return;
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest(rows);
      over =
        target &&
        group.contains(target) &&
        target !== source &&
        !drag(target, "dragover", e, transfer)
          ? target
          : undefined;
    } else {
      if (
        !cancel &&
        over &&
        over.isConnected &&
        over.contains(document.elementFromPoint(e.clientX, e.clientY))
      )
        drag(over, "drop", e, transfer);
      if (started) drag(source, "dragend", e, transfer);
      mouse(grip, "mouseup", e);
    }
  };
}

export function listenForTouch() {
  for (const type of ["mousedown", "mousemove"] as const) {
    document.addEventListener(
      type,
      (event) => {
        if (
          !event.isTrusted ||
          !(event.target instanceof Element) ||
          !event.target.matches(crop)
        )
          return;
        const point = bitmapPoint(event.target, event);
        if (point === event) return;
        event.stopImmediatePropagation();
        mouse(event.target, type, point, event.buttons);
      },
      true,
    );
  }
  // Polymer ignores compatibility clicks for 2.5s after another touch.
  // Let Create receive its native tap even during that interval. Only
  // suppress the follow-up click when a touchend actually produced a tap.
  const liveTaps = new WeakMap<Event, Element>();
  document.addEventListener(
    "tap",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const source = (event as CustomEvent<{ preventer?: TouchEvent }>).detail
        ?.preventer;
      if (source?.type !== "touchend" || !source.cancelable) return;
      if (target.closest("header .ytcpAppHeaderCreateIcon")) {
        source.preventDefault();
        return;
      }
      // Create closes on tap. Go live has no selection handler and needs the
      // anchor click, which can land behind the menu once the dialog closes.
      const link = target.closest<HTMLAnchorElement>(
        ".ytcpAppHeaderCreationMenu a[href]",
      );
      if (
        !link ||
        source.changedTouches?.length !== 1 ||
        source.touches.length ||
        link.origin !== location.origin ||
        (link.target && link.target !== "_self") ||
        !link.pathname.endsWith("/livestreaming") ||
        link.closest("[disabled],[aria-disabled=true]") ||
        source.defaultPrevented ||
        event.defaultPrevented
      )
        return;
      source.preventDefault();
      if (source.defaultPrevented) liveTaps.set(source, target);
    },
    true,
  );
  // Polymer records the latest touch target at document bubble. Dispatch
  // on that exact child at window bubble so its click guard accepts it.
  window.addEventListener(
    "touchend",
    (event) => {
      const target = liveTaps.get(event);
      if (target?.isConnected) mouse(target, "click", event.changedTouches[0]);
    },
    { passive: true },
  );
  // The hover buttons replace the status text in place. Reveal them only
  // after release and consume this first tap so it cannot activate a new
  // button (including Delete) under the finger.
  let activeCell: Element | null = null;
  document.addEventListener(
    "touchstart",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const cell = e.target.closest<HTMLElement>(
        "ytgn-video-translation-hover-cell",
      );
      if (activeCell && activeCell !== cell) {
        activeCell.dispatchEvent(new MouseEvent("mouseleave"));
        activeCell = null;
      }
      if (
        !cell ||
        e.touches.length !== 1 ||
        e.target.closest("button,a,[role=button],input,ytcp-icon-button")
      )
        return;
      const start = e.touches[0];
      const finish = (end: TouchEvent) => {
        cell.removeEventListener("touchend", finish);
        cell.removeEventListener("touchcancel", finish);
        const point = end.changedTouches[0];
        if (
          !end.cancelable ||
          end.type !== "touchend" ||
          end.touches.length ||
          !point ||
          Math.hypot(
            start.clientX - point.clientX,
            start.clientY - point.clientY,
          ) > 10
        )
          return;
        end.preventDefault();
        activeCell = cell;
        mouse(cell, "mouseover", point);
      };
      cell.addEventListener("touchend", finish, { passive: false });
      cell.addEventListener("touchcancel", finish);
    },
    { capture: true, passive: true },
  );
  let active:
    | {
        id: number;
        node: Element;
        update: (e: PointerEvent, end: boolean, cancel: boolean) => void;
      }
    | undefined;
  let hover: Element | null = null;
  function finish(e: PointerEvent, cancel: boolean) {
    const last = active;
    if (!last) return;
    active = undefined;
    last.update(e, true, cancel);
    if (last.node.hasPointerCapture(last.id))
      last.node.releasePointerCapture(last.id);
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse" || !(e.target instanceof Element)) return;
      if (active) finish(e, true);
      if (!e.isPrimary || e.button !== 0) return;
      const target = e.target;
      if (hover && !hover.closest(charts)?.contains(target)) {
        if (hover.isConnected) mouse(hover, "mouseout", e);
        hover = null;
      }
      const graph = target.closest(charts);
      const corner = target.closest(crop);
      const grip = target.closest(handle);
      if (graph && !target.closest("button,a,input,[role=button]")) {
        // Use Studio's own hovercard/formatter. Keep vertical scrolling and
        // native taps, including click-to-seek on audience retention charts.
        const point = (at: PointerEvent, _end: boolean, cancel: boolean) => {
          const hit = document.elementFromPoint(at.clientX, at.clientY);
          const next = !cancel && hit && graph.contains(hit) ? hit : null;
          if (hover && hover !== next) mouse(hover, "mouseout", at);
          if (next && next !== hover) mouse(next, "mouseover", at);
          hover = next;
          if (next) mouse(next, "mousemove", at);
        };
        point(e, false, false);
        active = { id: e.pointerId, node: target, update: point };
      } else if (corner || grip) {
        const node = (corner ?? grip)!;
        const update = corner
          ? (at: PointerEvent, end: boolean) =>
              mouse(
                node,
                end ? "mouseup" : "mousemove",
                bitmapPoint(node, at),
                end ? 0 : 1,
              )
          : reorder(node, e);
        if (!update) return;
        if (corner) mouse(node, "mousedown", bitmapPoint(node, e), 1);
        e.preventDefault();
        active = { id: e.pointerId, node, update };
        if (node.isConnected && e.isTrusted)
          node.setPointerCapture(e.pointerId);
      }
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (active?.id === e.pointerId) active.update(e, false, false);
    },
    true,
  );
  for (const name of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const) {
    document.addEventListener(
      name,
      (e) => {
        if (active?.id === e.pointerId) finish(e, name !== "pointerup");
      },
      true,
    );
  }

  // ytve already consumes touchstart/move/end. Its "down" handler uses
  // hoverPlayheadPositionPx, populated only by a move on the empty surface.
  document.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || !(e.target instanceof Element)) return;
      if (e.target.matches("ytve-timeline-markers,ytcp-video-player-timeline"))
        mouse(e.target, "mousemove", e.touches[0]);
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    "touchcancel",
    (e) => {
      if (
        e.target instanceof Element &&
        e.changedTouches.length &&
        e.target.closest(
          "ytve-timeline,ytve-preview-panel,ytve-timeline-horizontal-scrollbar",
        )
      ) {
        mouse(e.target, "mouseup", e.changedTouches[0]);
      }
    },
    { capture: true, passive: true },
  );
}
