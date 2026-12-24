import fs from "node:fs";
import path from "node:path";
import db from "./connection";

type ExportedLabel = {
  answer_id: number;
  question: string;
  label: "pass" | "fail";
  reason: string;
  created_at: string;
  resolution: "judge_wrong" | "human_wrong" | "ambiguous" | null;
  resolution_note: string | null;
};

type ExportedJudgment = {
  answer_id: number;
  question: string;
  verdict: "pass" | "fail";
  reason: string;
  model: string;
  prompt_version: "v1" | "v2";
  created_at: string;
};

const labels = db
  .prepare<[], ExportedLabel>(
    `SELECT
      labels.answer_id,
      answers.question,
      labels.label,
      labels.reason,
      labels.created_at,
      resolutions.resolution,
      resolutions.note AS resolution_note
    FROM labels
    JOIN answers ON answers.id = labels.answer_id
    LEFT JOIN resolutions ON resolutions.answer_id = labels.answer_id
    ORDER BY labels.answer_id`,
  )
  .all();

const judgments = db
  .prepare<[], ExportedJudgment>(
    `SELECT
      judgments.answer_id,
      answers.question,
      judgments.verdict,
      judgments.reason,
      judgments.model,
      judgments.prompt_version,
      judgments.created_at
    FROM judgments
    JOIN answers ON answers.id = judgments.answer_id
    ORDER BY judgments.answer_id, judgments.prompt_version`,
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

const judgmentsPath = path.resolve(
  __dirname,
  "..",
  "..",
  "data",
  "judgments.json",
);

fs.writeFileSync(
  judgmentsPath,
  `${JSON.stringify(judgments, null, 2)}\n`,
  "utf8",
);
console.log(`Exported ${judgments.length} judgments to ${judgmentsPath}`);
