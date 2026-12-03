import fs from "node:fs";
import path from "node:path";
import TestReportViewer, {
  type TestReportData,
} from "@/components/TestReportViewer";

export const dynamic = "force-dynamic";

const EMPTY_REPORT: TestReportData = {
  generatedAt: "Not generated yet — run `npm run test:report`",
  overallSuccess: false,
  totalTests: 0,
  passedTests: 0,
  failedTests: 0,
  passRate: "0.0",
  unitTestsCount: 0,
  integrationTestsCount: 0,
  totalDurationMs: 0,
  suites: [],
};

function loadTestReport(): TestReportData {
  const reportPath = path.join(process.cwd(), "src", "data", "testReport.json");
  if (!fs.existsSync(reportPath)) {
    return EMPTY_REPORT;
  }
  try {
    return JSON.parse(fs.readFileSync(reportPath, "utf8")) as TestReportData;
  } catch {
    return EMPTY_REPORT;
  }
}

export default function TestReportPage() {
  const report = loadTestReport();
  return <TestReportViewer report={report} />;
}
