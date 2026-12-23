import fs from "node:fs";
import path from "node:path";
import db from "./connection";

type ExportedLabel = {
  answer_id: number;
  question: string;
  label: "pass" | "fail";
  reason: string;
  created_at: string;
};

const labels = db
  .prepare<[], ExportedLabel>(
    `SELECT
      labels.answer_id,
      answers.question,
      labels.label,
      labels.reason,
      labels.created_at
    FROM labels
    JOIN answers ON answers.id = labels.answer_id
    ORDER BY labels.answer_id`,
  )
  .all();

const labelsPath = path.resolve(
  __dirname,
  "..",
  "..",
  "data",
  "labels.json",
);

fs.mkdirSync(path.dirname(labelsPath), { recursive: true });
fs.writeFileSync(labelsPath, `${JSON.stringify(labels, null, 2)}\n`, "utf8");
console.log(`Exported ${labels.length} labels to ${labelsPath}`);
