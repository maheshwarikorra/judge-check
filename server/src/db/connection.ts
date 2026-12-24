import Database from "better-sqlite3";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

dotenv.config();

const env = z
  .object({
    DB_PATH: z.string().optional(),
  })
  .parse(process.env);

const databasePath =
  env.DB_PATH ?? path.resolve(__dirname, "..", "..", "data.db");
const schemaPath = path.resolve(__dirname, "schema.sql");

const db = new Database(databasePath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(schemaPath, "utf8"));

type JudgmentColumn = {
  name: string;
};

const judgmentColumns = db
  .prepare<[], JudgmentColumn>("PRAGMA table_info(judgments)")
  .all();

if (!judgmentColumns.some((column) => column.name === "model")) {
  db.exec(
    "ALTER TABLE judgments ADD COLUMN model TEXT NOT NULL DEFAULT ''",
  );
}

const migratedJudgmentColumns = db
  .prepare<[], JudgmentColumn>("PRAGMA table_info(judgments)")
  .all();

if (
  !migratedJudgmentColumns.some(
    (column) => column.name === "prompt_version",
  )
) {
  db.pragma("foreign_keys = OFF");
  db.exec(
    `CREATE TABLE judgments_migrated (
      answer_id INTEGER NOT NULL,
      verdict TEXT NOT NULL CHECK (verdict IN ('pass', 'fail')),
      reason TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT '',
      prompt_version TEXT NOT NULL DEFAULT 'v1'
        CHECK (prompt_version IN ('v1', 'v2')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (answer_id, prompt_version),
      FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE
    );
    INSERT INTO judgments_migrated
      (answer_id, verdict, reason, model, prompt_version, created_at)
    SELECT answer_id, verdict, reason, model, 'v1', created_at
    FROM judgments;
    DROP TABLE judgments;
    ALTER TABLE judgments_migrated RENAME TO judgments;`,
  );
  db.pragma("foreign_keys = ON");
}

export default db;
