import fs from "node:fs";
import path from "node:path";
import MermaidViewer from "@/components/MermaidViewer";

export const dynamic = "force-dynamic";

function loadMermaidSchema(): string {
  const schemaPath = path.join(
    process.cwd(),
    ".agents",
    "skills",
    "database",
    "references",
    "schema.mmd"
  );
  if (!fs.existsSync(schemaPath)) {
    return "erDiagram\n    %% schema.mmd not found at .agents/skills/database/references/schema.mmd";
  }
  return fs.readFileSync(schemaPath, "utf8").trim();
}

export default function MermaidDiagramPage() {
  const source = loadMermaidSchema();
  return <MermaidViewer source={source} />;
}
