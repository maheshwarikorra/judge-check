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

export default db;
