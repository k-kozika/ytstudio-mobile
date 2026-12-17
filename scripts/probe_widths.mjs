/**
 * Spot-check selected Studio components with the built UserScript.
 * Only local CSS and anonymous, reduced markup are loaded (see tests/fixture.ts).
 * Run after pnpm build with a Node version supporting TypeScript type stripping.
 */
import { chromium, webkit } from "@playwright/test";
import { studio } from "../tests/fixture.ts";
import {
  sizes,
  modules,
  cases,
  markup,
  measureWidths,
} from "../tests/width-cases.ts";

console.log(["engine", "probe", ...sizes].join(","));
for (const engine of [chromium, webkit]) {
  const executablePath =
    engine === webkit ? process.env.WEBKIT_EXECUTABLE_PATH : undefined;
  const browser = await engine.launch({ executablePath });
  try {
    const page = await browser.newPage({
      hasTouch: true,
      serviceWorkers: "block",
    });
    await studio(page, markup, modules);
    const measurements = [];
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 844 });
      measurements.push(await page.evaluate(measureWidths));
    }
    for (const [i, name] of [...cases.keys()].entries()) {
      console.log(
        [engine.name(), name, ...measurements.map((values) => values[i])].join(
          ",",
        ),
      );
    }
  } finally {
    await browser.close();
  }
}
