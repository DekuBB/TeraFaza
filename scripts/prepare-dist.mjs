import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const STATIC_SRC = join(ROOT, ".vercel/output/static");
const PUBLIC_SRC = join(ROOT, "public");
const SERVER_FUNC = join(ROOT, ".vercel/output/functions/__server.func/index.mjs");

async function main() {
  console.log("[prepare-dist] Preparing dist/ directory for production deployment...");

  // 1. Clean and create dist/
  if (existsSync(DIST)) {
    rmSync(DIST, { recursive: true, force: true });
  }
  mkdirSync(DIST, { recursive: true });

  // 2. Copy static files from .vercel/output/static if present
  if (existsSync(STATIC_SRC)) {
    console.log("[prepare-dist] Copying static assets from .vercel/output/static to dist/...");
    cpSync(STATIC_SRC, DIST, { recursive: true });
  }

  // 3. Also ensure public/ assets are present
  if (existsSync(PUBLIC_SRC)) {
    console.log("[prepare-dist] Ensuring public/ files are copied to dist/...");
    cpSync(PUBLIC_SRC, DIST, { recursive: true });
  }

  // 4. Generate pre-rendered HTML files using the built server handler
  let renderedHtml = "";
  if (existsSync(SERVER_FUNC)) {
    try {
      console.log("[prepare-dist] Rendering index.html from server bundle...");
      const serverModule = await import(SERVER_FUNC);
      const handler = serverModule.default;

      if (handler && typeof handler.fetch === "function") {
        // Render root /
        const resRoot = await handler.fetch(new Request("http://localhost/"));
        if (resRoot.ok) {
          renderedHtml = await resRoot.text();
          writeFileSync(join(DIST, "index.html"), renderedHtml, "utf8");
          // SPA fallback for generic static servers
          writeFileSync(join(DIST, "200.html"), renderedHtml, "utf8");
          writeFileSync(join(DIST, "404.html"), renderedHtml, "utf8");
          console.log("[prepare-dist] Successfully generated dist/index.html");
        }

        // Render /login
        try {
          const resLogin = await handler.fetch(new Request("http://localhost/login"));
          if (resLogin.ok) {
            const loginHtml = await resLogin.text();
            mkdirSync(join(DIST, "login"), { recursive: true });
            writeFileSync(join(DIST, "login/index.html"), loginHtml, "utf8");
            console.log("[prepare-dist] Successfully generated dist/login/index.html");
          }
        } catch (e) {
          console.warn("[prepare-dist] Could not pre-render /login:", e.message);
        }
      }
    } catch (err) {
      console.warn("[prepare-dist] Warning rendering via server bundle:", err.message);
    }
  }

  // Fallback: If index.html was not generated, synthesize one from assets
  if (!existsSync(join(DIST, "index.html"))) {
    console.log("[prepare-dist] Generating fallback index.html...");
    const assetsDir = join(DIST, "assets");
    let cssTag = "";
    let jsTags = "";

    if (existsSync(assetsDir)) {
      const { readdirSync } = await import("node:fs");
      const files = readdirSync(assetsDir);
      const cssFile = files.find((f) => f.endsWith(".css"));
      const jsFiles = files.filter((f) => f.endsWith(".js"));
      const mainJs = jsFiles.find((f) => f.startsWith("index-")) || jsFiles[0];

      if (cssFile) {
        cssTag = `<link rel="stylesheet" href="/assets/${cssFile}">`;
      }
      if (mainJs) {
        jsTags = `<script type="module" src="/assets/${mainJs}"></script>`;
      }
    }

    const fallbackHtml = `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <title>TeraFaza</title>
  <meta name="description" content="TeraFaza — kop, buduj i przetrwaj noc. Sandbox 2D na telefon i Telegram.">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Pixelify+Sans:wght@500;600;700&display=swap">
  ${cssTag}
</head>
<body>
  <div id="root"></div>
  ${jsTags}
</body>
</html>`;
    writeFileSync(join(DIST, "index.html"), fallbackHtml, "utf8");
    writeFileSync(join(DIST, "200.html"), fallbackHtml, "utf8");
    writeFileSync(join(DIST, "404.html"), fallbackHtml, "utf8");
  }

  console.log("[prepare-dist] Build output in dist/ is ready!");
  process.exit(0);
}

main().catch((err) => {
  console.error("[prepare-dist] Fatal error:", err);
  process.exit(1);
});
