import { getMessages } from "./messages";

// After touchend Polymer cancels clicks aimed at a different element for
// 2.5s, including clicks forwarded from our buttons. These Studio controls
// all bind on-tap. Only fall back when capture cancelled the forwarded
// click before it even reached the target, never after a normal activation.
export function activateReportControl(target: HTMLElement) {
  if (
    !target.isConnected ||
    target.closest('[disabled],[aria-disabled="true"]')
  )
    return;
  const click = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    composed: true,
    view: window,
  });
  let delivered = false;
  const receive = () => {
    delivered = true;
  };
  target.addEventListener("click", receive, true);
  target.dispatchEvent(click);
  target.removeEventListener("click", receive, true);
  if (!delivered && click.defaultPrevented) {
    target.dispatchEvent(
      new CustomEvent("tap", {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { x: 0, y: 0, sourceEvent: click },
      }),
    );
  }
}

// Keep Studio's own pickers, focus handling and selection state. Polymer
// retains inactive branches (including the other comparison modes) in the
// sidebar with display:none. The collapsed sidebar still has layout boxes.
function controls(panel: HTMLElement, selector: string) {
  return [...panel.querySelectorAll<HTMLElement>(selector)].filter(
    (el) =>
      el.getClientRects().length &&
      !el.closest('[disabled],[aria-disabled="true"]'),
  );
}

function targets(panel: HTMLElement) {
  const dates = controls(panel, "yta-time-picker #picker-trigger");
  const metrics = controls(
    panel,
    ":is(#metric-picker,#primary-comparison-metric-picker,#secondary-comparison-metric-picker) #column-picker-trigger",
  );
  const filters = controls(panel, "yta-explore-filter-bar #text-input");
  const chips = controls(
    panel,
    'yta-explore-filter-bar ytcp-chip[id^="chip-"]',
  );
  const add = controls(panel, ".add-comparison-button button")[0];
  const remove = controls(panel, ".remove-comparison-button button")[0];
  return { dates, metrics, filters, chips, add, remove };
}

// The filter menu is portalled to body. Neither the position of the
// second comparison input nor the available space above a software
// keyboard is constant. Use whichever side of the input has more room.
function filterFocus(event: FocusEvent) {
  const input = event.target;
  if (
    !(input instanceof HTMLInputElement) ||
    !input.matches("yta-explore-filter-bar #text-input") ||
    !matchMedia("(max-width: 1119px)").matches
  )
    return;
  const viewport = window.visualViewport;
  const style = document.body.style;
  const position = () => {
    const top = viewport?.offsetTop ?? 0;
    const height = viewport?.height ?? innerHeight;
    const rect = input.getBoundingClientRect();
    const above = rect.top - top;
    const below = top + height - rect.bottom;
    style.setProperty(
      "--ysm-filter-before",
      (above > below ? 0 : Math.max(0, height - below + 4)) + "px",
    );
    style.setProperty(
      "--ysm-filter-after",
      (above > below ? Math.max(0, height - above + 4) : 0) + "px",
    );
  };
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const panel = event.currentTarget;
  panel?.addEventListener("scroll", position, options);
  viewport?.addEventListener("resize", position, options);
  viewport?.addEventListener("scroll", position, options);
  input.addEventListener(
    "blur",
    () => {
      listeners.abort();
      style.removeProperty("--ysm-filter-before");
      style.removeProperty("--ysm-filter-after");
    },
    { once: true },
  );
  position();
}

const mounted = new WeakMap<
  HTMLElement,
  { panel: HTMLElement; refresh: () => void; teardown: () => void }
>();

export function mountReportActions(page: HTMLElement, panel: HTMLElement) {
  const container = page.querySelector<HTMLElement>("#page-container");
  if (!container) return;
  const current = mounted.get(page);
  if (current?.panel === panel && page.querySelector(".ysm-report-controls"))
    return current.refresh();
  current?.teardown();
  const messages = getMessages();
  panel.addEventListener("focusin", filterFocus);
  const bar = document.createElement("div");
  bar.className = "ysm-report-controls";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", messages.reportControls);
  container.before(bar);
  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.className = "ysm-report-dismiss";
  dismiss.setAttribute("aria-label", messages.closeReportControls);
  container.append(dismiss);

  const toggle = () => {
    const icon = page.querySelector<HTMLElement>("#collapse-expand-icon");
    if (icon) activateReportControl(icon);
  };
  const open = () => !panel.hasAttribute("hide-sidebar");
  dismiss.addEventListener("click", () => {
    const source =
      bar.querySelector<HTMLElement>("[aria-expanded=true]") ??
      page.querySelector<HTMLElement>("#collapse-expand-icon");
    if (open()) toggle();
    source?.focus();
  });

  function action(name: string, title: string) {
    const button = document.createElement("button");
    button.type = "button";
    const text = document.createElement("span");
    text.textContent = title;
    button.append(text);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const { dates, metrics, filters, chips, add, remove } = targets(panel);
      const choices =
        name === "date"
          ? dates
          : name === "metric"
            ? metrics
            : name === "filter"
              ? filters
              : [remove || add];
      const target = choices[0];
      if (!target) return;

      // Never pick a comparison side for the user or remove a comparison
      // through a shortcut. Present the two native controls together.
      if (name !== "filter" && choices.length === 1 && target !== remove) {
        if (open()) toggle();
        activateReportControl(target);
        return;
      }
      if (open() && panel.dataset.ysmSection === name) {
        toggle();
        return;
      }
      panel.dataset.ysmSection = name;
      if (!open()) toggle();
      panel.scrollTop = 0;
      if (name === "filter" && choices.length === 1 && !chips.length) {
        target.focus({ preventScroll: true });
        activateReportControl(target);
      } else {
        target.scrollIntoView({ block: "nearest" });
        if (name !== "filter") target.focus({ preventScroll: true });
      }
    });
    bar.append(button);
    return (
      available: boolean,
      caption = title,
      active = false,
      popup = false,
    ) => {
      button.hidden = !available;
      if (text.textContent !== caption) text.textContent = caption;
      button.setAttribute(
        "aria-label",
        name === "date" && caption !== title
          ? messages.period(caption)
          : caption,
      );
      button.toggleAttribute("data-active", active);
      if (popup) {
        button.removeAttribute("aria-expanded");
        button.setAttribute("aria-haspopup", "dialog");
      } else {
        button.removeAttribute("aria-haspopup");
        button.setAttribute(
          "aria-expanded",
          String(open() && panel.dataset.ysmSection === name),
        );
      }
    };
  }
  const date = action("date", messages.period());
  const metric = action("metric", messages.metrics);
  const filter = action("filter", messages.filters());
  const compare = action("compare", messages.compare);

  let frame = 0;
  const update = () => {
    frame = 0;
    if (!open()) delete panel.dataset.ysmSection;
    const { dates, metrics, filters, chips, add, remove } = targets(panel);
    const period = dates[0]
      ?.querySelector(".dropdown-trigger-text")
      ?.textContent?.trim();
    date(
      !!dates.length,
      dates.length === 1 && period ? period : undefined,
      false,
      dates.length === 1,
    );
    metric(!!metrics.length, undefined, false, metrics.length === 1);
    filter(!!filters.length, messages.filters(chips.length), !!chips.length);
    compare(
      !!(add || remove),
      remove ? messages.comparing : undefined,
      !!remove,
      !remove,
    );
    bar.hidden =
      !dates.length && !metrics.length && !filters.length && !add && !remove;
  };
  const refresh = () => {
    frame ||= requestAnimationFrame(update);
  };
  const observer = new MutationObserver(refresh);
  observer.observe(panel, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: [
      "hide-sidebar",
      "hidden",
      "style",
      "disabled",
      "aria-disabled",
      "data-ysm-section",
    ],
  });
  update();
  mounted.set(page, {
    panel,
    refresh,
    teardown: () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      panel.removeEventListener("focusin", filterFocus);
      bar.remove();
      dismiss.remove();
    },
  });
}
