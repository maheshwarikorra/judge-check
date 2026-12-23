import express from "express";
import { z } from "zod";
import db from "./db/connection";
import { judgeRecord } from "./judge";

const app = express();

app.use(express.json());

const labelSchema = z.object({
  verdict: z.enum(["pass", "fail"]),
  reason: z.string().trim().min(1),
});

type RecordRow = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
  created_at: string;
  verdict: "pass" | "fail" | null;
  label_reason: string | null;
  judgment_verdict: "pass" | "fail" | null;
  judgment_reason: string | null;
  judgment_model: string | null;
  judgment_created_at: string | null;
};

type JudgeRecordRow = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
  label: "pass" | "fail" | null;
};

type JudgmentRow = {
  verdict: "pass" | "fail";
  reason: string;
  model: string;
  created_at: string;
};

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.get("/records", (_request, response) => {
  const rows = db
    .prepare<[], RecordRow>(
      `SELECT
        answers.id,
        answers.question,
        answers.source_text,
        answers.chatbot_answer,
        answers.created_at,
        labels.label AS verdict,
        labels.reason AS label_reason,
        judgments.verdict AS judgment_verdict,
        judgments.reason AS judgment_reason,
        judgments.model AS judgment_model,
        judgments.created_at AS judgment_created_at
      FROM answers
      LEFT JOIN labels ON labels.answer_id = answers.id
      LEFT JOIN judgments ON judgments.answer_id = answers.id
      ORDER BY answers.id`,
    )
    .all();

  const records = rows.map((row) => {
    if (row.verdict !== null && row.label_reason === null) {
      throw new Error(`Label for answer ${row.id} has no reason`);
    }

    if (
      row.judgment_verdict !== null &&
      (row.judgment_reason === null ||
        row.judgment_model === null ||
        row.judgment_created_at === null)
    ) {
      throw new Error(`Judgment for answer ${row.id} is incomplete`);
    }

    return {
      id: row.id,
      question: row.question,
      source_text: row.source_text,
      chatbot_answer: row.chatbot_answer,
      created_at: row.created_at,
      label:
        row.verdict === null
          ? null
          : { verdict: row.verdict, reason: row.label_reason },
      judgment:
        row.judgment_verdict === null
          ? null
          : {
              verdict: row.judgment_verdict,
              reason: row.judgment_reason,
              model: row.judgment_model,
              created_at: row.judgment_created_at,
            },
    };
  });

  response.json(records);
});

app.post("/records/:id/label", (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return response.status(404).json({ error: "Record not found" });
  }

  const parsed = labelSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({
      error: "Invalid label",
      issues: parsed.error.issues,
    });
  }

  const answer = db
    .prepare<[number], { id: number }>(
      "SELECT id FROM answers WHERE id = ?",
    )
    .get(id);

  if (!answer) {
    return response.status(404).json({ error: "Record not found" });
  }

  db.prepare<[number, "pass" | "fail", string]>(
    `INSERT INTO labels (answer_id, label, reason)
    VALUES (?, ?, ?)
    ON CONFLICT(answer_id) DO UPDATE SET
      label = excluded.label,
      reason = excluded.reason`,
  ).run(id, parsed.data.verdict, parsed.data.reason);

  return response.json({
    label: {
      verdict: parsed.data.verdict,
      reason: parsed.data.reason,
    },
  });
});

app.post("/judge/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return response.status(404).json({ error: "Record not found" });
  }

  const record = db
    .prepare<[number], JudgeRecordRow>(
      `SELECT
        answers.id,
        answers.question,
        answers.source_text,
        answers.chatbot_answer,
        labels.label
      FROM answers
      LEFT JOIN labels ON labels.answer_id = answers.id
      WHERE answers.id = ?`,
    )
    .get(id);

  if (!record) {
    return response.status(404).json({ error: "Record not found" });
  }

  if (record.label === null) {
    return response.status(409).json({
      error: "Record has not been labeled",
    });
  }

  try {
    const result = await judgeRecord({
      question: record.question,
      sourceText: record.source_text,
      chatbotAnswer: record.chatbot_answer,
    });

    const judgment = db
      .prepare<[number, "pass" | "fail", string, string], JudgmentRow>(
        `INSERT INTO judgments (answer_id, verdict, reason, model)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(answer_id) DO UPDATE SET
          verdict = excluded.verdict,
          reason = excluded.reason,
          model = excluded.model,
          created_at = CURRENT_TIMESTAMP
        RETURNING verdict, reason, model, created_at`,
      )
      .get(id, result.verdict, result.reason, result.model);

    if (!judgment) {
      throw new Error("Unable to save judgment");
    }

    return response.json(judgment);
  } catch (error) {
    console.error(`Unable to judge record ${id}`, error);
    return response.status(500).json({
      error:
        error instanceof Error ? error.message : "Unable to judge record",
    });
  }
});

app.listen(3001, () => {
  console.log("Server listening on port 3001");
});
