---
name: ui-flow-overview
description: >-
  Keep the interactive React Flow UI architecture overview at `/overview`
  synchronized whenever adding, renaming, or modifying Next.js App Router pages,
  navigation links, sections, providers, or modals in Farmart Grocery. Make sure
  to use this skill whenever you add or edit any `src/app/**/page.tsx` route,
  change cross-page navigation links or modals, or touch `src/data/uiFlowData.ts`,
  `src/components/UIPageNode.tsx`, or `src/app/overview/page.tsx`.
---

# UI Flow Overview Synchronization (`ui-flow-overview`)

Use this runbook whenever a change introduces or modifies a page route, page
structure, modal/drawer, or cross-page navigation link so the React Flow
architecture map at `/overview` stays accurate.

## Files Involved

1. `src/data/uiFlowData.ts` — Canonical page metadata (`PROJECT_PAGES`) and
   directional link definitions (`PAGE_FLOW_LINKS`).
2. `src/components/UIPageNode.tsx` — Miniature visual wireframe preview
   (`MiniPageWireframe`) and custom node/edge components (`UIPageNode`,
   `SharedLayerNode`, `UIFlowEdge`).
3. `src/app/overview/page.tsx` — React Flow canvas coordinates, `<MiniMap />`
   colors, shared layer nodes, and edge wiring (`buildInitialNodes`,
   `buildInitialEdges`).

## Current Registered Routes

| Route | File | Role |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Home Storefront (SQLite `/api/*`) |
| `/products` | `src/app/products/page.tsx` | Product Catalog & Search (`GET /api/products`) |
| `/products/[id]` | `src/app/products/[id]/page.tsx` | Dynamic Product Detail (`GET /api/products/[id]`) |
| `/cart` | `src/app/cart/page.tsx` | Persistent Shopping Cart & Checkout |
| `/design` | `src/app/design/page.tsx` | Design System & Tokens (`DESIGN.md`) |
| `/overview` | `src/app/overview/page.tsx` | UI Flow & Sitemap Overview (React Flow Canvas) |
| `/docs` | `src/app/docs/page.tsx` | Swagger UI (OpenAPI 3.0.3, raw at `/api/docs`) |
| `/mermaid` | `src/app/mermaid/page.tsx` | SQLite Database ER Diagram (Mermaid) |
| `/test-report` | `src/app/test-report/page.tsx` | Backend Unit, Integration & V8 Coverage Report |

## Step-by-Step Synchronization Checklist

### 1. Update Route & Link Metadata (`src/data/uiFlowData.ts`)
- Add or update the route entry in `PROJECT_PAGES` (`UIPageMetadata`):
  - Required fields: `id`, `route`, `sampleHref`, `title`, `subtitle`, `filePath`,
    `routeType`, `accentColor`, `pastelBg`, `badgeBg`, `badgeText`, `borderColor`,
    `description`, `components`, `modals`, `sections`, and `stats`.
  - Include `queryParams` when the route consumes URL query parameters.
- Register every new or modified navigation trigger in `PAGE_FLOW_LINKS`
  (`PageLinkDetail`):
  - Fields: `id`, `sourcePageId`, `targetPageId`, `triggerComponent`,
    `triggerLabel`, `targetHref`, `category`, `description`.
  - Use a valid `FlowCategory`: `"shopping" | "breadcrumb" | "global-nav" | "self-dynamic" | "system"`.
- Recalculate `stats.sectionsCount`, `stats.componentsCount`,
  `stats.outgoingCount`, and `stats.incomingCount` for all affected pages.

### 2. Update Miniature Wireframe (`src/components/UIPageNode.tsx`)
- Add or update the route branch in `MiniPageWireframe({ route })` so the
  `<UIPageNode />` card visually mirrors the real page layout on the canvas.
- Keep colors aligned with `DESIGN.md` warm/semantic palette (avoid off-brand
  neon violet/cyan combinations).

### 3. Update React Flow Canvas (`src/app/overview/page.tsx`)
- Add or adjust node coordinates `(x, y)` in `buildInitialNodes` to avoid
  overlapping nodes and preserve a clear left-to-right shopping funnel.
- Register the node's accent color in `<MiniMap nodeColor={...} />`.
- Wire directional `<UIFlowEdge />` definitions in `buildInitialEdges` with
  appropriate handles (`top`, `bottom`, `left`, `right`) and `FlowCategory`.
- If new shared global providers or `<Dialog />` overlays are added, update
  `sharedNodes` in `buildInitialNodes`.

## Verification

1. Run the UI flow audit script to verify route coverage and wireframe alignment:
   ```bash
   node .agents/skills/ui-flow-overview/scripts/audit-ui-flow.mjs
   ```
2. Verify TypeScript and lint pass:
   ```bash
   npx tsc --noEmit && npm run lint
   ```
