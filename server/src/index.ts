import express from "express";
import { z } from "zod";
import db from "./db/connection";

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
        labels.reason AS label_reason
      FROM answers
      LEFT JOIN labels ON labels.answer_id = answers.id
      ORDER BY answers.id`,
    )
    .all();

  const records = rows.map((row) => {
    if (row.verdict !== null && row.label_reason === null) {
      throw new Error(`Label for answer ${row.id} has no reason`);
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

app.listen(3001, () => {
  console.log("Server listening on port 3001");
});
