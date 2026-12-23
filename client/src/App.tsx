import { useEffect, useState } from "react";
import "./App.css";

type Verdict = "pass" | "fail";

type Label = {
  verdict: Verdict;
  reason: string;
};

type Judgment = {
  verdict: Verdict;
  reason: string;
  model: string;
  created_at: string;
};

type RecordItem = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
  created_at: string;
  label: Label | null;
  judgment: Judgment | null;
};

type LabelResponse = {
  label: Label;
};

function App() {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRecords() {
      try {
        const response = await fetch("/api/records");
        if (!response.ok) {
          throw new Error(`Unable to load records (${response.status})`);
        }

        const data = (await response.json()) as RecordItem[];
        setRecords(data);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load records",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadRecords();
  }, []);

  const currentRecord = records[currentIndex];

  useEffect(() => {
    setVerdict(currentRecord?.label?.verdict ?? null);
    setReason(currentRecord?.label?.reason ?? "");
  }, [currentRecord]);

  async function saveLabel() {
    if (!currentRecord || !verdict || reason.trim() === "") {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/records/${currentRecord.id}/label`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verdict, reason: reason.trim() }),
      });

      if (!response.ok) {
        throw new Error(`Unable to save label (${response.status})`);
      }

      const data = (await response.json()) as LabelResponse;
      const updatedRecords = records.map((record) =>
        record.id === currentRecord.id
          ? { ...record, label: data.label }
          : record,
      );
      setRecords(updatedRecords);

      const nextIndex = updatedRecords.findIndex(
        (record, index) => index > currentIndex && record.label === null,
      );
      const wrappedIndex = updatedRecords.findIndex(
        (record) => record.label === null,
      );
      if (nextIndex !== -1) {
        setCurrentIndex(nextIndex);
      } else if (wrappedIndex !== -1) {
        setCurrentIndex(wrappedIndex);
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to save label",
      );
    } finally {
      setSaving(false);
    }
  }

  function move(direction: -1 | 1) {
    setCurrentIndex((index) =>
      Math.min(Math.max(index + direction, 0), records.length - 1),
    );
  }

  if (loading) {
    return <main className="status">Loading records...</main>;
  }

  if (error && records.length === 0) {
    return <main className="status error">{error}</main>;
  }

  if (!currentRecord) {
    return <main className="status">No records available.</main>;
  }

  const labeledCount = records.filter((record) => record.label !== null).length;
  const canSave = verdict !== null && reason.trim() !== "" && !saving;

  return (
    <main className="page">
      <header>
        <p className="eyebrow">Record labeler</p>
        <h1>Review chatbot answers</h1>
        <p className="progress">
          {labeledCount} of {records.length} labeled
        </p>
      </header>

      {error && <p className="error-message">{error}</p>}

      <section className="record" aria-live="polite">
        <p className="record-number">
          Record {currentIndex + 1} of {records.length}
        </p>
        <h2>{currentRecord.question}</h2>

        <div className="field">
          <span>Source text</span>
          <p>{currentRecord.source_text}</p>
        </div>

        <div className="field">
          <span>Chatbot answer</span>
          <p>{currentRecord.chatbot_answer}</p>
        </div>

        <section className="llm-response">
          <h3>LLM response</h3>
          {currentRecord.judgment ? (
            <>
              <p className={`judgment-verdict ${currentRecord.judgment.verdict}`}>
                {currentRecord.judgment.verdict.toUpperCase()}
              </p>
              <p>{currentRecord.judgment.reason}</p>
              <p className="judgment-meta">
                {currentRecord.judgment.model} ·{" "}
                {currentRecord.judgment.created_at}
              </p>
            </>
          ) : (
            <p className="judgment-empty">No judged result yet.</p>
          )}
        </section>

        <fieldset>
          <legend>Verdict</legend>
          <div className="verdict-buttons">
            <button
              type="button"
              className={verdict === "pass" ? "selected" : ""}
              onClick={() => setVerdict("pass")}
            >
              Pass
            </button>
            <button
              type="button"
              className={verdict === "fail" ? "selected" : ""}
              onClick={() => setVerdict("fail")}
            >
              Fail
            </button>
          </div>
        </fieldset>

        <label className="reason">
          Reason
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={4}
            placeholder="Explain the verdict"
          />
        </label>

        <button
          type="button"
          className="save"
          disabled={!canSave}
          onClick={() => void saveLabel()}
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </section>

      <nav aria-label="Record navigation">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => move(-1)}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={currentIndex === records.length - 1}
          onClick={() => move(1)}
        >
          Next
        </button>
      </nav>
    </main>
  );
}

export default App;
