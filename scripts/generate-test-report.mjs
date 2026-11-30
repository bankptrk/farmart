import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const inputPath = path.join(rootDir, "data", "test-results.json");
const outputPath = path.join(rootDir, "public", "test-report.html");

if (!fs.existsSync(inputPath)) {
  console.error(`Test results JSON not found at: ${inputPath}`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));

const suites = (raw.testResults || []).map((suite) => {
  const relPath = path.relative(rootDir, suite.name || "");
  const isUnit = relPath.includes("/unit/") || relPath.includes(".unit.");
  const type = isUnit ? "unit" : "integration";
  const assertions = (suite.assertionResults || []).map((a) => ({
    title: a.title,
    fullName: a.fullName,
    ancestorTitles: a.ancestorTitles || [],
    status: a.status,
    duration: Number((a.duration ?? 0).toFixed(2)),
    failureMessages: a.failureMessages || [],
  }));
  const passed = assertions.filter((a) => a.status === "passed").length;
  const failed = assertions.filter((a) => a.status === "failed").length;
  const durationMs = Math.max(
    0,
    Math.round((suite.endTime ?? 0) - (suite.startTime ?? 0))
  );

  return {
    name: relPath,
    type,
    status: suite.status,
    durationMs,
    passed,
    failed,
    total: assertions.length,
    assertions,
  };
});

const totalTests = raw.numTotalTests ?? 0;
const passedTests = raw.numPassedTests ?? 0;
const failedTests = raw.numFailedTests ?? 0;
const passRate =
  totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : "0.0";
const unitTestsCount = suites
  .filter((s) => s.type === "unit")
  .reduce((acc, s) => acc + s.total, 0);
const integrationTestsCount = suites
  .filter((s) => s.type === "integration")
  .reduce((acc, s) => acc + s.total, 0);
const totalDurationMs = suites.reduce((acc, s) => acc + s.durationMs, 0);
const generatedAt = new Date().toISOString();
const overallSuccess = Boolean(raw.success) && failedTests === 0;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const reportDataJson = JSON.stringify({
  generatedAt,
  overallSuccess,
  totalTests,
  passedTests,
  failedTests,
  passRate,
  unitTestsCount,
  integrationTestsCount,
  totalDurationMs,
  suites,
}).replace(/</g, "\\u003c");

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Farmart Grocery — Backend Test Report</title>
    <style>
      :root {
        --bg: #f7f8fa;
        --card: #ffffff;
        --border: #e5e7eb;
        --text: #111827;
        --muted: #6b7280;
        --amber: #fab528;
        --emerald: #059669;
        --emerald-bg: #ecfdf5;
        --emerald-border: #a7f3d0;
        --rose: #dc2626;
        --rose-bg: #fef2f2;
        --rose-border: #fecaca;
        --sky: #0284c7;
        --sky-bg: #f0f9ff;
        --purple: #7c3aed;
        --purple-bg: #f5f3ff;
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        background: var(--bg);
        color: var(--text);
        min-height: 100vh;
      }

      header {
        position: sticky;
        top: 0;
        z-index: 20;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid var(--border);
      }

      .header-inner {
        max-width: 1360px;
        margin: 0 auto;
        padding: 14px 24px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .title-wrap {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      h1 {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
        letter-spacing: -0.02em;
      }

      .meta {
        margin: 2px 0 0;
        font-size: 12px;
        color: var(--muted);
      }

      .pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .pill-pass {
        background: var(--emerald-bg);
        color: var(--emerald);
        border: 1px solid var(--emerald-border);
      }

      .pill-fail {
        background: var(--rose-bg);
        color: var(--rose);
        border: 1px solid var(--rose-border);
      }

      .pill-unit {
        background: var(--sky-bg);
        color: var(--sky);
        border: 1px solid #bae6fd;
      }

      .pill-integration {
        background: var(--purple-bg);
        color: var(--purple);
        border: 1px solid #ddd6fe;
      }

      .nav-links {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .btn {
        border: 1px solid var(--border);
        background: var(--card);
        color: var(--text);
        font-size: 12px;
        font-weight: 700;
        padding: 7px 12px;
        border-radius: 8px;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .btn:hover { background: #f9fafb; }

      .btn-active {
        background: #111827;
        color: #ffffff;
        border-color: #111827;
      }

      .btn-active:hover { background: #1f2937; }

      main {
        max-width: 1360px;
        margin: 0 auto;
        padding: 24px;
        display: grid;
        gap: 20px;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 14px;
      }

      .kpi {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 16px 18px;
      }

      .kpi-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--muted);
      }

      .kpi-value {
        margin-top: 6px;
        font-size: 28px;
        font-weight: 900;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }

      .kpi-sub {
        margin-top: 4px;
        font-size: 11px;
        color: var(--muted);
      }

      .progress-track {
        height: 8px;
        background: #e5e7eb;
        border-radius: 999px;
        overflow: hidden;
        margin-top: 10px;
      }

      .progress-fill {
        height: 100%;
        background: ${overallSuccess ? "#10b981" : "#ef4444"};
        width: ${passRate}%;
      }

      .toolbar {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 12px 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .filter-group {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .search-input {
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 7px 12px;
        font-size: 12px;
        width: 260px;
        max-width: 100%;
        outline: none;
      }

      .search-input:focus {
        border-color: var(--amber);
        box-shadow: 0 0 0 3px rgba(250, 181, 40, 0.2);
      }

      .suites {
        display: grid;
        gap: 14px;
      }

      .suite-card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        overflow: hidden;
      }

      .suite-head {
        padding: 14px 18px;
        background: #fcfcfd;
        border-bottom: 1px solid var(--border);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .suite-name {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13px;
        font-weight: 800;
      }

      .suite-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: var(--muted);
      }

      .test-list {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      .test-row {
        padding: 11px 18px;
        border-bottom: 1px solid #f3f4f6;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
      }

      .test-row:last-child { border-bottom: none; }

      .test-left {
        display: flex;
        align-items: flex-start;
        gap: 10px;
      }

      .dot {
        width: 18px;
        height: 18px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 900;
        flex-shrink: 0;
        margin-top: 1px;
      }

      .dot-pass { background: var(--emerald-bg); color: var(--emerald); }
      .dot-fail { background: var(--rose-bg); color: var(--rose); }

      .ancestors {
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 2px;
      }

      .duration {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11px;
        color: var(--muted);
        white-space: nowrap;
      }

      .error-box {
        margin-top: 8px;
        padding: 10px 12px;
        background: var(--rose-bg);
        border: 1px solid var(--rose-border);
        border-radius: 8px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11px;
        color: #991b1b;
        white-space: pre-wrap;
        overflow-x: auto;
      }

      .empty {
        text-align: center;
        padding: 40px;
        color: var(--muted);
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <header>
      <div class="header-inner">
        <div class="title-wrap">
          <a href="/" class="btn">&larr; Storefront</a>
          <div>
            <h1>Farmart Grocery — Backend Test Report</h1>
            <p class="meta">
              Vitest Unit + Integration Suite (SQLite Backend) • Generated ${escapeHtml(generatedAt)}
            </p>
          </div>
          <span class="pill ${overallSuccess ? "pill-pass" : "pill-fail"}">
            ${overallSuccess ? "ALL TESTS PASSED" : `${failedTests} FAILED`}
          </span>
        </div>

        <div class="nav-links">
          <a href="/docs" class="btn">Swagger /docs</a>
          <a href="/mermaid.html" class="btn">ER Diagram</a>
        </div>
      </div>
    </header>

    <main>
      <section class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label">Total Tests</div>
          <div class="kpi-value">${totalTests}</div>
          <div class="kpi-sub">${suites.length} test suites executed</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Passed</div>
          <div class="kpi-value" style="color: var(--emerald)">${passedTests}</div>
          <div class="progress-track"><div class="progress-fill"></div></div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Failed</div>
          <div class="kpi-value" style="color: ${failedTests > 0 ? "var(--rose)" : "var(--text)"}">${failedTests}</div>
          <div class="kpi-sub">Pass rate: ${passRate}%</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Unit vs Integration</div>
          <div class="kpi-value" style="font-size: 22px">${unitTestsCount} / ${integrationTestsCount}</div>
          <div class="kpi-sub">Unit tests / Integration tests</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Total Duration</div>
          <div class="kpi-value" style="font-size: 22px">${totalDurationMs} ms</div>
          <div class="kpi-sub">Isolated in-memory SQLite</div>
        </div>
      </section>

      <section class="toolbar">
        <div class="filter-group" id="filterGroup">
          <button type="button" class="btn btn-active" data-filter="all">All (${totalTests})</button>
          <button type="button" class="btn" data-filter="unit">Unit (${unitTestsCount})</button>
          <button type="button" class="btn" data-filter="integration">Integration (${integrationTestsCount})</button>
          <button type="button" class="btn" data-filter="failed">Failed (${failedTests})</button>
        </div>
        <input
          type="search"
          id="searchInput"
          class="search-input"
          placeholder="Filter test cases..."
        />
      </section>

      <section id="suitesContainer" class="suites"></section>
    </main>

    <script>
      const REPORT = ${reportDataJson};
      let activeFilter = "all";
      let searchTerm = "";

      const container = document.getElementById("suitesContainer");
      const filterGroup = document.getElementById("filterGroup");
      const searchInput = document.getElementById("searchInput");

      function esc(str) {
        return String(str)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      function render() {
        const q = searchTerm.trim().toLowerCase();
        const filteredSuites = REPORT.suites
          .filter((suite) => {
            if (activeFilter === "unit" && suite.type !== "unit") return false;
            if (activeFilter === "integration" && suite.type !== "integration") return false;
            return true;
          })
          .map((suite) => {
            const assertions = suite.assertions.filter((a) => {
              if (activeFilter === "failed" && a.status !== "failed") return false;
              if (q && !a.fullName.toLowerCase().includes(q) && !suite.name.toLowerCase().includes(q)) {
                return false;
              }
              return true;
            });
            return { ...suite, assertions };
          })
          .filter((s) => s.assertions.length > 0);

        if (filteredSuites.length === 0) {
          container.innerHTML = '<div class="suite-card"><div class="empty">No matching test cases found.</div></div>';
          return;
        }

        container.innerHTML = filteredSuites
          .map((suite) => {
            const typeBadge =
              suite.type === "unit"
                ? '<span class="pill pill-unit">Unit</span>'
                : '<span class="pill pill-integration">Integration</span>';
            const statusBadge =
              suite.failed === 0
                ? '<span class="pill pill-pass">' + suite.passed + '/' + suite.total + ' Passed</span>'
                : '<span class="pill pill-fail">' + suite.failed + ' Failed</span>';

            const rows = suite.assertions
              .map((a) => {
                const isPass = a.status === "passed";
                const errors = a.failureMessages.length
                  ? '<div class="error-box">' + esc(a.failureMessages.join("\\n\\n")) + '</div>'
                  : "";
                return (
                  '<li class="test-row">' +
                    '<div class="test-left">' +
                      '<span class="dot ' + (isPass ? "dot-pass" : "dot-fail") + '">' + (isPass ? "✓" : "✕") + '</span>' +
                      '<div>' +
                        '<div class="ancestors">' + esc(a.ancestorTitles.join(" › ")) + '</div>' +
                        '<div><strong>' + esc(a.title) + '</strong></div>' +
                        errors +
                      '</div>' +
                    '</div>' +
                    '<span class="duration">' + a.duration + ' ms</span>' +
                  '</li>'
                );
              })
              .join("");

            return (
              '<article class="suite-card">' +
                '<div class="suite-head">' +
                  '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
                    typeBadge +
                    '<span class="suite-name">' + esc(suite.name) + '</span>' +
                  '</div>' +
                  '<div class="suite-meta">' +
                    '<span>' + suite.durationMs + ' ms</span>' +
                    statusBadge +
                  '</div>' +
                '</div>' +
                '<ul class="test-list">' + rows + '</ul>' +
              '</article>'
            );
          })
          .join("");
      }

      filterGroup.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-filter]");
        if (!btn) return;
        activeFilter = btn.dataset.filter;
        filterGroup.querySelectorAll("button").forEach((b) => b.classList.remove("btn-active"));
        btn.classList.add("btn-active");
        render();
      });

      searchInput.addEventListener("input", (e) => {
        searchTerm = e.target.value;
        render();
      });

      render();
    </script>
  </body>
</html>
`;

fs.writeFileSync(outputPath, html, "utf8");
console.log(
  `Generated HTML test report: ${path.relative(rootDir, outputPath)} (${passedTests}/${totalTests} passed)`
);
