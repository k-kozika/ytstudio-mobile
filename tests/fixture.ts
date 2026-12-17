import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

const sheets = new Map<string, string>();
sheets.set("base", readFileSync("studio/creatorstudio.css", "utf8"));
// Inspect only the CSS strings. Never execute the captured Studio bundles.
function sheet(name: string) {
  if (!sheets.has(name)) {
    const line = readFileSync("studio/modules/" + name + ".js", "utf8").split(
      "\n",
      1,
    )[0];
    const css = line.slice('"use strict";_F_installCss('.length, -2);
    sheets.set(name, JSON.parse(css.replaceAll("\\'", "'")));
  }
  return sheets.get(name)!;
}

export const extra =
  "live_streaming,analytics,other_sections,channel_monetization";
export const script = "dist/youtube-studio-mobile.user.js";

export async function studio(
  page: Page,
  content: string,
  modules: string[] = [],
  lang = "ja",
) {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.addInitScript({ path: script });
  const links = ["base", ...modules]
    .map((name) => '<link rel="stylesheet" href="/' + name + '.css">')
    .join("");
  await page.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/fixture")
      return route.fulfill({
        contentType: "text/html; charset=UTF-8",
        body: `<!doctype html>
      <html lang="${lang}"><head><meta name="viewport" content="width=1100,user-scalable=no">${links}
      <style>body {margin:0} html {font-size:10px}</style></head><body>${content}</body></html>`,
      });
    if (
      path.endsWith(".css") &&
      ["base", ...modules].includes(path.slice(1, -4))
    )
      return route.fulfill({
        contentType: "text/css; charset=UTF-8",
        body: sheet(path.slice(1, -4)),
      });
    return route.abort();
  });
  await page.goto("https://studio.youtube.com/fixture");
  await expect(page.locator("#ysm-style")).toHaveCount(1);
}

export async function fit(page: Page, selector: string) {
  const overflow = await page
    .locator(selector)
    .evaluateAll((elements) =>
      elements
        .map(
          (el) =>
            [
              el.localName +
                (el.id
                  ? "#" + el.id
                  : el.classList.length
                    ? "." + el.classList[0]
                    : ""),
              el.scrollWidth - el.clientWidth,
            ] as const,
        )
        .filter(([, delta]) => delta > 1),
    );
  expect(overflow).toEqual([]);
}
