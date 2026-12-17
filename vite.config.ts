import { defineConfig } from "vite";
import monkey from "vite-plugin-monkey";

export default defineConfig({
  build: { target: "es2020", minify: false, cssMinify: false },
  plugins: [
    {
      name: "readable-inline-css",
      apply: "build",
      enforce: "post",
      transform(code, id) {
        if (!id.endsWith(".css?inline")) return;

        // Vite escapes newlines in inline CSS. Keep them visible in the userscript.
        const statement = this.parse(code).body[0];
        if (
          statement?.type !== "ExportDefaultDeclaration" ||
          statement.declaration.type !== "Literal" ||
          typeof statement.declaration.value !== "string"
        )
          this.error("Expected inline CSS to be exported as a string");

        const css = statement.declaration.value.replace(/\\|`|\$\{/g, "\\$&");
        return "export default `" + css + "`";
      },
    },
    monkey({
      entry: "src/main.ts",
      userscript: {
        name: "YouTube Studio Mobile",
        namespace: "youtube-studio-mobile",
        description: "Responsive layout and touch controls for YouTube Studio",
        match: ["https://studio.youtube.com/*"],
        "run-at": "document-start",
        noframes: true,
        grant: "none",
        license: "Apache-2.0",
        supportURL: "https://github.com/k-kozika/ytstudio-mobile/issues",
        homepageURL: "https://github.com/k-kozika/ytstudio-mobile"
      },
      build: { fileName: "youtube-studio-mobile.user.js" },
    }),
  ],
});
