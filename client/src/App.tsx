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
  prompt_version: "v1" | "v2";
  created_at: string;
};

type ResolutionType = "judge_wrong" | "human_wrong" | "ambiguous";

type Resolution = {
  resolution: ResolutionType;
  note: string;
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
  judgments: Judgment[];
  resolution: Resolution | null;
};

type LabelResponse = {
  label: Label;
};

type Stats = {
  total_judged: number;
  agreement_count: number;
  agreement_percent: number;
  false_passes: number;
  false_fails: number;
  human_passes: number;
  human_fails: number;
};

type StatsResponse = {
  versions: Record<"v1" | "v2", Stats>;
};

type ResolutionResponse = {
  resolution: Resolution;
};

type ResolutionDraft = {
  resolution: ResolutionType | "";
  note: string;
};

function Dashboard({
  records,
  onResolutionSaved,
}: {
  records: RecordItem[];
  onResolutionSaved: (recordId: number, resolution: Resolution) => void;
}) {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [drafts, setDrafts] = useState<Record<number, ResolutionDraft>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const response = await fetch("/api/stats");
        if (!response.ok) {
          throw new Error(`Unable to load stats (${response.status})`);
        }

        setStats((await response.json()) as StatsResponse);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load stats",
        );
      }
    }

    void loadStats();
  }, []);

  useEffect(() => {
    const initialDrafts: Record<number, ResolutionDraft> = {};
    for (const record of records) {
      initialDrafts[record.id] = {
        resolution: record.resolution?.resolution ?? "",
        note: record.resolution?.note ?? "",
      };
    }
    setDrafts(initialDrafts);
  }, [records]);

  async function saveResolution(recordId: number) {
    const draft = drafts[recordId];
    if (!draft?.resolution || draft.note.trim() === "") {
      return;
    }

    setSavingId(recordId);
    setError(null);

    try {
      const response = await fetch(`/api/records/${recordId}/resolution`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolution: draft.resolution,
          note: draft.note.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Unable to save resolution (${response.status})`);
      }

      const data = (await response.json()) as ResolutionResponse;
      onResolutionSaved(recordId, data.resolution);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to save resolution",
      );
    } finally {
      setSavingId(null);
    }
  }

  function updateDraft(
    recordId: number,
    update: Partial<ResolutionDraft>,
  ): void {
    setDrafts((current) => ({
      ...current,
      [recordId]: {
        resolution: current[recordId]?.resolution ?? "",
        note: current[recordId]?.note ?? "",
        ...update,
      },
    }));
  }

  const disagreements = records.filter(
    (record) =>
      record.label !== null &&
      record.judgment !== null &&
      record.label.verdict !== record.judgment.verdict,
  );

  return (
    <section className="dashboard">
      <header>
        <p className="eyebrow">Dashboard</p>
        <h1>Judge agreement</h1>
      </header>

      {error && <p className="error-message">{error}</p>}

      {stats ? (
        <>
          {(["v1", "v2"] as const).map((version) => (
            <section
              className="stats"
              aria-label={`${version} judge statistics`}
              key={version}
            >
              <h3>{version.toUpperCase()}</h3>
              <div>
                <span>Total judged</span>
                <strong>{stats.versions[version].total_judged}</strong>
              </div>
              <div>
                <span>Agreement</span>
                <strong>
                  {stats.versions[version].agreement_count} (
                  {stats.versions[version].agreement_percent}%)
                </strong>
              </div>
              <div>
                <span>False passes</span>
                <strong>{stats.versions[version].false_passes}</strong>
              </div>
              <div>
                <span>False fails</span>
                <strong>{stats.versions[version].false_fails}</strong>
              </div>
              <div>
                <span>My passes</span>
                <strong>{stats.versions[version].human_passes}</strong>
              </div>
              <div>
                <span>My fails</span>
                <strong>{stats.versions[version].human_fails}</strong>
              </div>
            </section>
          ))}
        </>
      ) : (
        <p>Loading stats...</p>
      )}

      <h2>Disagreements</h2>
      {disagreements.length === 0 ? (
        <p>No disagreements found.</p>
      ) : (
        disagreements.map((record) => {
          const draft = drafts[record.id] ?? {
            resolution: "",
            note: "",
          };
          const canSave =
            draft.resolution !== "" &&
            draft.note.trim() !== "" &&
            savingId !== record.id;

          return (
            <article className="disagreement" key={record.id}>
              <h3>{record.question}</h3>
              <div className="field">
                <span>Source text</span>
                <p>{record.source_text}</p>
              </div>
              <div className="field">
                <span>Chatbot answer</span>
                <p>{record.chatbot_answer}</p>
              </div>
              <div className="comparison">
                <div>
                  <span>My verdict: {record.label?.verdict}</span>
                  <p>{record.label?.reason}</p>
                </div>
                <div>
                  <span>Judge verdict: {record.judgment?.verdict}</span>
                  <p>{record.judgment?.reason}</p>
                </div>
              </div>
              <label>
                Resolution
                <select
                  value={draft.resolution}
                  onChange={(event) =>
                    updateDraft(record.id, {
                      resolution: event.target.value as ResolutionType | "",
                    })
                  }
                >
                  <option value="">Select resolution</option>
                  <option value="judge_wrong">Judge wrong</option>
                  <option value="human_wrong">Human wrong</option>
                  <option value="ambiguous">Ambiguous</option>
                </select>
              </label>
              <label>
                Note
                <textarea
                  value={draft.note}
                  onChange={(event) =>
                    updateDraft(record.id, { note: event.target.value })
                  }
                  rows={3}
                />
              </label>
              <button
                type="button"
                disabled={!canSave}
                onClick={() => void saveResolution(record.id)}
              >
                {savingId === record.id ? "Saving..." : "Save resolution"}
              </button>
            </article>
          );
        })
      )}
    </section>
  );
}

function App() {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"review" | "dashboard">("review");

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

  function updateResolution(recordId: number, resolution: Resolution): void {
    setRecords((current) =>
      current.map((record) =>
        record.id === recordId ? { ...record, resolution } : record,
      ),
    );
  }

  if (loading) {
    return <main className="app-page status">Loading records...</main>;
  }

  if (error && records.length === 0) {
    return <main className="app-page status error">{error}</main>;
  }

  if (!currentRecord) {
    return <main className="app-page status">No records available.</main>;
  }

  const labeledCount = records.filter((record) => record.label !== null).length;
  const canSave = verdict !== null && reason.trim() !== "" && !saving;

  return (
    <main className="app-page">
      <nav className="view-nav" aria-label="Application views">
        <button
          type="button"
          className={view === "review" ? "selected" : ""}
          onClick={() => setView("review")}
        >
          Review
        </button>
        <button
          type="button"
          className={view === "dashboard" ? "selected" : ""}
          onClick={() => setView("dashboard")}
        >
          Dashboard
        </button>
      </nav>

      {view === "dashboard" ? (
        <Dashboard
          records={records}
          onResolutionSaved={updateResolution}
        />
      ) : (
        <>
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
              {currentRecord.judgments.length > 0 ? (
                currentRecord.judgments.map((judgment) => (
                  <div className="judgment" key={judgment.prompt_version}>
                    <p className={`judgment-verdict ${judgment.verdict}`}>
                      {judgment.prompt_version.toUpperCase()} ·{" "}
                      {judgment.verdict.toUpperCase()}
                    </p>
                    <p>{judgment.reason}</p>
                    <p className="judgment-meta">
                      {judgment.model} · {judgment.created_at}
                    </p>
                  </div>
                ))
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
        </>
      )}
    </main>
  );
}

export default App;
