#!/usr/bin/env node
/**
 * Audits alignment between Next.js App Router pages (`src/app/**\/page.tsx`),
 * `src/data/uiFlowData.ts` (`PROJECT_PAGES`), and `src/components/UIPageNode.tsx`
 * (`MiniPageWireframe`).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "../../../..");

function findPageRoutes(dir, base = "") {
  const routes = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "api") continue;
      const segment = entry.name.startsWith("(") ? base : `${base}/${entry.name}`;
      routes.push(...findPageRoutes(full, segment));
    } else if (entry.name === "page.tsx") {
      routes.push(base || "/");
    }
  }
  return routes.sort();
}

const appDir = path.join(appRoot, "src", "app");
const uiFlowPath = path.join(appRoot, "src", "data", "uiFlowData.ts");
const nodePath = path.join(appRoot, "src", "components", "UIPageNode.tsx");

const appRoutes = findPageRoutes(appDir);
const uiFlowText = fs.readFileSync(uiFlowPath, "utf8");
const nodeText = fs.readFileSync(nodePath, "utf8");

const registeredRoutes = [...uiFlowText.matchAll(/route:\s*"([^"]+)"/g)].map(
  (m) => m[1]
);
const wireframeRoutes = [
  ...nodeText.matchAll(/route\s*===\s*"([^"]+)"/g),
].map((m) => m[1]);

const missingFileRoutes = registeredRoutes.filter((r) => !appRoutes.includes(r));
const unregisteredRoutes = appRoutes.filter(
  (r) => !registeredRoutes.includes(r)
);
const missingWireframes = registeredRoutes.filter(
  (r) => !wireframeRoutes.includes(r) && r !== "/overview"
);

console.log(`App Router pages (${appRoutes.length}): ${appRoutes.join(", ")}`);
console.log(
  `Registered in PROJECT_PAGES (${registeredRoutes.length}): ${registeredRoutes.join(", ")}`
);

if (unregisteredRoutes.length > 0) {
  console.log(
    `Info — tool/utility pages not in PROJECT_PAGES: ${unregisteredRoutes.join(", ")}`
  );
}

let hasErrors = false;
if (missingFileRoutes.length > 0) {
  console.error(
    `ERROR: PROJECT_PAGES references non-existent routes: ${missingFileRoutes.join(", ")}`
  );
  hasErrors = true;
}
if (missingWireframes.length > 0) {
  console.error(
    `WARNING: Registered routes missing explicit MiniPageWireframe branch: ${missingWireframes.join(", ")}`
  );
}

if (hasErrors) {
  process.exit(1);
}
console.log("OK: UI Flow Overview metadata matches existing App Router pages.");
