import express from "express";
import db from "./db/connection";

const app = express();

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.get("/records", (_request, response) => {
  const records = db.prepare("SELECT * FROM answers ORDER BY id").all();
  response.json(records);
});

app.listen(3001, () => {
  console.log("Server listening on port 3001");
});
