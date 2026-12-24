# Judge prompt comparison

## Problem

The project compares two versions of a prompt that judges whether a chatbot answer is supported by source text. The original app used a server, database, API key, and LLM calls. This demo is a read-only static build that presents the saved results without any of those dependencies.

The live demo shows saved results. The LLM judge runs locally, so no
API key is exposed. To run it yourself, follow the setup steps below.

## How it works

The client loads `client/public/demo-data.json`, which contains the saved records, human labels, v1 and v2 judgments, dashboard statistics, and resolutions. The demo displays the source text, chatbot answer, one human label, and the saved verdicts from both prompt versions. It has no server, API key, or LLM call.

The review view is read-only: there are no labeling inputs or save controls. The dashboard shows the saved statistics and mismatch details.

## Saved results

The saved data contains 80 records, 58 human labels, 49 v1 judgments, 39 v2 judgments, and no saved resolutions.

### v1

- Total judged: 49
- Agreement: 47 of 49 (96%)
- False passes: 1
- False fails: 1
- Human passes: 28
- Human fails: 21

### v2

- Total judged: 39
- Agreement: 36 of 39 (92%)
- False passes: 1
- False fails: 2
- Human passes: 23
- Human fails: 16

The v1 and v2 numbers above are the exact saved statistics. V2 judged fewer records than v1.

## The two original mismatches

The original v1 run had two mismatches:

1. **Harbor lighthouse (record 201):** the human label was `pass`, while v1 was `fail`. The source says the harbor lighthouse has a red tower and a white lantern room; the chatbot says the harbor lighthouse is red. This showed me that claim scope matters: a statement about the red tower is not necessarily a complete description of the whole lighthouse. V2 also returned `fail`.
2. **Canyon trail (record 208):** the human label was `fail`, while v1 was `pass`. The source says the trail is 4.2 miles; the chatbot says it is "about four miles." This showed me that reasonable rounding needs an explicit policy. V2 explicitly permits reasonable rounding and also returned `pass`.

These mismatches taught me that prompt changes can make a policy explicit but cannot guarantee agreement with a single human labeler.

## Limitations

- The dataset is small and made up.
- There is only one human labeler, so the labels represent one person's judgments rather than an inter-rater consensus.
- The saved v1 and v2 runs do not cover the same number of records.
- There are no saved resolutions in the current static data.

## Run locally

Prerequisites: Node.js and npm.

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite.

To create the static production build:

```bash
cd client
npm run build
npm run preview
```

The production build is written to `client/dist`. It only serves the static client and `demo-data.json`; it does not start the server or make LLM calls.
