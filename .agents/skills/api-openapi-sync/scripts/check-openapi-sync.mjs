#!/usr/bin/env node
/**
 * Verifies 2-way synchronization between Next.js App Router API handlers
 * (`src/app/api/**\/route.ts`) and OpenAPI paths documented in `src/lib/openapi.ts`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "../../../..");

function findApiRoutes(dir, prefix = "/api") {
  const routes = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const seg = entry.name.replace(/^\[(.+)\]$/, "{$1}");
      routes.push(...findApiRoutes(full, `${prefix}/${seg}`));
    } else if (entry.name === "route.ts") {
      routes.push(prefix);
    }
  }
  return routes.sort();
}

const apiDir = path.join(appRoot, "src", "app", "api");
const openApiPath = path.join(appRoot, "src", "lib", "openapi.ts");

const routePaths = findApiRoutes(apiDir);
const openApiText = fs.readFileSync(openApiPath, "utf8");
const documentedPaths = [
  ...new Set(
    [...openApiText.matchAll(/"(\/api(?:\/[A-Za-z0-9_{}-]+)*)":\s*\{/g)].map(
      (m) => m[1]
    )
  ),
].sort();

const undocumented = routePaths.filter((p) => !documentedPaths.includes(p));
const orphaned = documentedPaths.filter((p) => !routePaths.includes(p));

console.log(`Implemented route.ts handlers : ${routePaths.length}`);
console.log(`Documented OpenAPI paths      : ${documentedPaths.length}`);

let failed = false;
if (undocumented.length > 0) {
  console.error(
    `ERROR: Undocumented API routes missing from src/lib/openapi.ts:\n  - ${undocumented.join("\n  - ")}`
  );
  failed = true;
}
if (orphaned.length > 0) {
  console.error(
    `ERROR: OpenAPI paths with no matching route.ts handler:\n  - ${orphaned.join("\n  - ")}`
  );
  failed = true;
}

if (failed) {
  process.exit(1);
}
console.log("OK: All implemented API routes and OpenAPI paths are in 2-way sync.");
