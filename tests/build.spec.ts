import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { script } from "./fixture";

test("the published userscript keeps function names and multiline CSS", () => {
  const source = readFileSync(script, "utf8");
  expect(source).toContain("function mountControls(");
  expect(source).toMatch(/html\[data-ysm\] \{\r?\n\s+--ysm-bg: /);
});
