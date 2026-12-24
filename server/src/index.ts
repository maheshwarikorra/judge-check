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

const resolutionSchema = z.object({
  resolution: z.enum(["judge_wrong", "human_wrong", "ambiguous"]),
  note: z.string().trim().min(1),
});

type RecordRow = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
  created_at: string;
  verdict: "pass" | "fail" | null;
  label_reason: string | null;
  resolution: "judge_wrong" | "human_wrong" | "ambiguous" | null;
  resolution_note: string | null;
  resolution_created_at: string | null;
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
  prompt_version: "v1" | "v2";
  created_at: string;
};

type JudgmentRecordRow = JudgmentRow & {
  answer_id: number;
};

type StatsRow = {
  prompt_version: "v1" | "v2";
  total_judged: number;
  agreement_count: number;
  false_passes: number;
  false_fails: number;
  human_passes: number;
  human_fails: number;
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
        resolutions.resolution,
        resolutions.note AS resolution_note,
        resolutions.created_at AS resolution_created_at
      FROM answers
      LEFT JOIN labels ON labels.answer_id = answers.id
      LEFT JOIN resolutions ON resolutions.answer_id = answers.id
      ORDER BY answers.id`,
    )
    .all();
  const judgments = db
    .prepare<[], JudgmentRecordRow>(
      `SELECT
        answer_id,
        verdict,
        reason,
        model,
        prompt_version,
        created_at
      FROM judgments
      ORDER BY answer_id, prompt_version`,
    )
    .all();
  const judgmentsByAnswerId = new Map<
    number,
    JudgmentRecordRow[]
  >();

  for (const judgment of judgments) {
    const answerJudgments = judgmentsByAnswerId.get(judgment.answer_id) ?? [];
    answerJudgments.push(judgment);
    judgmentsByAnswerId.set(judgment.answer_id, answerJudgments);
  }

  const records = rows.map((row) => {
    if (row.verdict !== null && row.label_reason === null) {
      throw new Error(`Label for answer ${row.id} has no reason`);
    }

    if (
      row.resolution !== null &&
      (row.resolution_note === null || row.resolution_created_at === null)
    ) {
      throw new Error(`Resolution for answer ${row.id} is incomplete`);
    }

    const answerJudgments = judgmentsByAnswerId.get(row.id) ?? [];
    const v1Judgment = answerJudgments.find(
      (judgment) => judgment.prompt_version === "v1",
    );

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
      judgments: answerJudgments.map((judgment) => ({
        verdict: judgment.verdict,
        reason: judgment.reason,
        model: judgment.model,
        prompt_version: judgment.prompt_version,
        created_at: judgment.created_at,
      })),
      judgment:
        v1Judgment === undefined
          ? null
          : {
              verdict: v1Judgment.verdict,
              reason: v1Judgment.reason,
              model: v1Judgment.model,
              prompt_version: v1Judgment.prompt_version,
              created_at: v1Judgment.created_at,
            },
      resolution:
        row.resolution === null
          ? null
          : {
              resolution: row.resolution,
              note: row.resolution_note,
              created_at: row.resolution_created_at,
            },
    };
  });

  response.json(records);
});

app.get("/stats", (_request, response) => {
  const statsRows = db
    .prepare<[], StatsRow>(
      `SELECT
        judgments.prompt_version,
        COUNT(*) AS total_judged,
        COALESCE(SUM(labels.label = judgments.verdict), 0) AS agreement_count,
        COALESCE(SUM(labels.label = 'fail' AND judgments.verdict = 'pass'), 0)
          AS false_passes,
        COALESCE(SUM(labels.label = 'pass' AND judgments.verdict = 'fail'), 0)
          AS false_fails,
        COALESCE(SUM(labels.label = 'pass'), 0) AS human_passes,
        COALESCE(SUM(labels.label = 'fail'), 0) AS human_fails
      FROM labels
      JOIN judgments ON judgments.answer_id = labels.answer_id
      GROUP BY judgments.prompt_version`,
    )
    .all();
  const versions = {
    v1: {
      total_judged: 0,
      agreement_count: 0,
      agreement_percent: 0,
      false_passes: 0,
      false_fails: 0,
      human_passes: 0,
      human_fails: 0,
    },
    v2: {
      total_judged: 0,
      agreement_count: 0,
      agreement_percent: 0,
      false_passes: 0,
      false_fails: 0,
      human_passes: 0,
      human_fails: 0,
    },
  };

  for (const stats of statsRows) {
    versions[stats.prompt_version] = {
      total_judged: stats.total_judged,
      agreement_count: stats.agreement_count,
      agreement_percent:
        stats.total_judged === 0
          ? 0
          : Math.round((stats.agreement_count / stats.total_judged) * 100),
      false_passes: stats.false_passes,
      false_fails: stats.false_fails,
      human_passes: stats.human_passes,
      human_fails: stats.human_fails,
    };
  }

  response.json({ versions });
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

app.post("/records/:id/resolution", (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return response.status(404).json({ error: "Record not found" });
  }

  const parsed = resolutionSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({
      error: "Invalid resolution",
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

  const resolution = db
    .prepare<
      [number, "judge_wrong" | "human_wrong" | "ambiguous", string],
      {
        resolution: "judge_wrong" | "human_wrong" | "ambiguous";
        note: string;
        created_at: string;
      }
    >(
      `INSERT INTO resolutions (answer_id, resolution, note)
      VALUES (?, ?, ?)
      ON CONFLICT(answer_id) DO UPDATE SET
        resolution = excluded.resolution,
        note = excluded.note,
        created_at = CURRENT_TIMESTAMP
      RETURNING resolution, note, created_at`,
    )
    .get(id, parsed.data.resolution, parsed.data.note);

  if (!resolution) {
    throw new Error("Unable to save resolution");
  }

  return response.json({ resolution });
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
      .prepare<
        [number, "pass" | "fail", string, string, "v1" | "v2"],
        JudgmentRow
      >(
        `INSERT INTO judgments
          (answer_id, verdict, reason, model, prompt_version)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(answer_id, prompt_version) DO NOTHING
        RETURNING verdict, reason, model, prompt_version, created_at`,
      )
      .get(
        id,
        result.verdict,
        result.reason,
        result.model,
        result.promptVersion,
      );

    const savedJudgment =
      judgment ??
      db
        .prepare<
          [number, "v1" | "v2"],
          JudgmentRow
        >(
          `SELECT verdict, reason, model, prompt_version, created_at
          FROM judgments
          WHERE answer_id = ? AND prompt_version = ?`,
        )
        .get(id, result.promptVersion);

    if (!savedJudgment) {
      throw new Error("Unable to save judgment");
    }

    return response.json(savedJudgment);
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
