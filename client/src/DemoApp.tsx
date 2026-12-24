import { useEffect, useMemo, useState } from "react";
import "./DemoApp.css";

type Verdict = "pass" | "fail";
type ResolutionType = "judge_wrong" | "human_wrong" | "ambiguous";

type RecordItem = {
  id: number;
  question: string;
  source_text: string;
  chatbot_answer: string;
  created_at: string;
};

type Label = {
  answer_id: number;
  label: Verdict;
  reason: string;
  created_at: string;
};

type Judgment = {
  answer_id: number;
  verdict: Verdict;
  reason: string;
  model: string;
  prompt_version: "v1" | "v2";
  created_at: string;
};

type Resolution = {
  answer_id: number;
  resolution: ResolutionType;
  note: string;
  created_at: string;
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

type DemoData = {
  records: RecordItem[];
  labels: Label[];
  judgments: Judgment[];
  stats: {
    versions: Record<"v1" | "v2", Stats>;
  };
  resolutions: Resolution[];
};

type ViewRecord = RecordItem & {
  label: Label | undefined;
  judgments: Judgment[];
  resolution: Resolution | undefined;
};

function resolutionLabel(resolution: ResolutionType): string {
  return {
    judge_wrong: "Judge wrong",
    human_wrong: "Human wrong",
    ambiguous: "Ambiguous",
  }[resolution];
}

function Dashboard({
  records,
  stats,
}: {
  records: ViewRecord[];
  stats: DemoData["stats"];
}) {
  const mismatches = records.filter((record) =>
    record.judgments.some(
      (judgment) =>
        record.label !== undefined &&
        judgment.verdict !== record.label.label,
    ),
  );

  return (
    <section className="dashboard">
      <header>
        <p className="eyebrow">Saved results</p>
        <h1>Judge agreement</h1>
      </header>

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

      <h2>Saved mismatches</h2>
      {mismatches.length === 0 ? (
        <p>No mismatches found.</p>
      ) : (
        mismatches.map((record) => (
          <article className="disagreement" key={record.id}>
            <h3>{record.question}</h3>
            <p>
              My verdict: <strong>{record.label?.label}</strong>
            </p>
            {record.judgments.map((judgment) => (
              <div className="comparison" key={judgment.prompt_version}>
                <div>
                  <span>
                    {judgment.prompt_version.toUpperCase()} verdict:{" "}
                    {judgment.verdict}
                  </span>
                  <p>{judgment.reason}</p>
                </div>
              </div>
            ))}
            {record.resolution ? (
              <p className="resolution">
                Resolution: {resolutionLabel(record.resolution.resolution)} —{" "}
                {record.resolution.note}
              </p>
            ) : (
              <p className="resolution">No resolution saved.</p>
            )}
          </article>
        ))
      )}
    </section>
  );
}

function DemoApp() {
  const [data, setData] = useState<DemoData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [view, setView] = useState<"review" | "dashboard">("review");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDemoData() {
      try {
        const response = await fetch("/demo-data.json");
        if (!response.ok) {
          throw new Error(`Unable to load demo data (${response.status})`);
        }
        setData((await response.json()) as DemoData);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load demo data",
        );
      }
    }

    void loadDemoData();
  }, []);

  const records = useMemo<ViewRecord[]>(() => {
    if (!data) {
      return [];
    }

    const labelsById = new Map(
      data.labels.map((label) => [label.answer_id, label]),
    );
    const judgmentsById = new Map<number, Judgment[]>();
    const resolutionsById = new Map(
      data.resolutions.map((resolution) => [
        resolution.answer_id,
        resolution,
      ]),
    );

    for (const judgment of data.judgments) {
      const answerJudgments = judgmentsById.get(judgment.answer_id) ?? [];
      answerJudgments.push(judgment);
      judgmentsById.set(judgment.answer_id, answerJudgments);
    }

    return data.records.map((record) => ({
      ...record,
      label: labelsById.get(record.id),
      judgments: judgmentsById.get(record.id) ?? [],
      resolution: resolutionsById.get(record.id),
    }));
  }, [data]);

  if (error) {
    return <main className="demo-page status error">{error}</main>;
  }

  if (!data) {
    return <main className="demo-page status">Loading saved results...</main>;
  }

  const currentRecord = records[currentIndex];
  if (!currentRecord) {
    return (
      <main className="demo-page status">No saved records available.</main>
    );
  }

  function move(direction: -1 | 1) {
    setCurrentIndex((index) =>
      Math.min(Math.max(index + direction, 0), records.length - 1),
    );
  }

  return (
    <main className="demo-page">
      <nav className="view-nav" aria-label="Demo views">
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
        <Dashboard records={records} stats={data.stats} />
      ) : (
        <>
          <header>
            <p className="eyebrow">Read-only demo</p>
            <h1>Judge comparison</h1>
            <p className="progress">
              {data.labels.length} saved human labels · {data.records.length}{" "}
              records
            </p>
          </header>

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
              <h3>Saved verdicts</h3>
              <div className="judgment">
                <p className="judgment-label">My label</p>
                <p
                  className={`judgment-verdict ${
                    currentRecord.label?.label ?? ""
                  }`}
                >
                  {currentRecord.label?.label.toUpperCase() ?? "UNLABELED"}
                </p>
                {currentRecord.label && <p>{currentRecord.label.reason}</p>}
              </div>

              {currentRecord.judgments.map((judgment) => (
                <div className="judgment" key={judgment.prompt_version}>
                  <p
                    className={`judgment-verdict ${judgment.verdict}`}
                  >
                    {judgment.prompt_version.toUpperCase()} ·{" "}
                    {judgment.verdict.toUpperCase()}
                  </p>
                  <p>{judgment.reason}</p>
                  <p className="judgment-meta">
                    {judgment.model} · {judgment.created_at}
                  </p>
                </div>
              ))}
            </section>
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

export default DemoApp;
