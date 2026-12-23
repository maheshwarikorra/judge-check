import db from "./db/connection";
import { judgeRecord } from "./judge";

type JudgeAllRecord = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
};

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isRateLimitError(error: unknown): error is { status: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 429
  );
}

async function judgeWithRateLimitRetry(record: JudgeAllRecord) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await judgeRecord({
        question: record.question,
        sourceText: record.source_text,
        chatbotAnswer: record.chatbot_answer,
      });
    } catch (error) {
      if (isRateLimitError(error) && attempt < 2) {
        console.warn(
          `Record ${record.id} was rate limited; retrying in 10 seconds`,
        );
        await sleep(10_000);
        continue;
      }

      throw error;
    }
  }

  throw new Error(`Unable to judge record ${record.id}`);
}

async function main(): Promise<void> {
  const records = db
    .prepare<[], JudgeAllRecord>(
      `SELECT
        answers.id,
        answers.question,
        answers.source_text,
        answers.chatbot_answer
      FROM answers
      JOIN labels ON labels.answer_id = answers.id
      LEFT JOIN judgments ON judgments.answer_id = answers.id
      WHERE judgments.answer_id IS NULL
      ORDER BY answers.id`,
    )
    .all();

  const finishedCount =
    db
      .prepare<[], { count: number }>(
        "SELECT COUNT(*) AS count FROM judgments",
      )
      .get()?.count ?? 0;
  const unlabeledCount =
    db
      .prepare<[], { count: number }>(
        `SELECT COUNT(*) AS count
        FROM answers
        LEFT JOIN labels ON labels.answer_id = answers.id
        WHERE labels.answer_id IS NULL`,
      )
      .get()?.count ?? 0;

  let succeeded = 0;
  let failed = 0;

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];

    try {
      const result = await judgeWithRateLimitRetry(record);
      db.prepare<[number, "pass" | "fail", string, string]>(
        `INSERT INTO judgments (answer_id, verdict, reason, model)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(answer_id) DO UPDATE SET
          verdict = excluded.verdict,
          reason = excluded.reason,
          model = excluded.model,
          created_at = CURRENT_TIMESTAMP`,
      ).run(record.id, result.verdict, result.reason, result.model);
      succeeded += 1;
      console.log(`Judged record ${record.id}`);
    } catch (error) {
      failed += 1;
      console.error(`Failed to judge record ${record.id}`, error);
    }

    if (index < records.length - 1) {
      await sleep(10_000);
    }
  }

  console.log(
    `Judge-all summary: ${succeeded} succeeded, ${failed} failed, ` +
      `${finishedCount} finished skipped, ${unlabeledCount} unlabeled skipped`,
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

void main().catch((error) => {
  console.error("Judge-all failed", error);
  process.exitCode = 1;
});
