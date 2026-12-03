import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const inputPath = path.join(rootDir, "data", "test-results.json");
const outputPath = path.join(rootDir, "src", "data", "testReport.json");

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

const report = {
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
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

console.log(
  `Generated test report data for /test-report: ${path.relative(rootDir, outputPath)} (${passedTests}/${totalTests} passed)`
);
