# Architecture

## Goal

Find where a long video answers a question, and link to that moment. With a Gemini key and model set it can also write an answer from those moments. That part has not been run against the real model yet.

Out of scope for now: user accounts, searching across videos, videos without English captions.

## Overview

```mermaid
flowchart LR
  UI[React] -->|HTTP| API[NestJS API]
  API --> DB[(PostgreSQL + pgvector)]
  API --> YT[yt-dlp captions]
  API --> EMB[MiniLM, in process]
  API -.->|optional| LLM[Gemini]
```

One API process and one database. Nothing here needs a second service or a queue yet.

## Two flows

**Ingest** (`POST /api/videos`), once per video:

captions → segments → chunks → embeddings → saved in one transaction

**Ask** (`POST /api/ask`), once per question:

question → embedding → up to 5 nearest chunks → prompt → answer + sources

## Modules

- `videos`: the videos table, and saving a video with its chunks
- `transcripts`: gets captions and parses them into timed segments
- `ingestion`: runs the ingest flow; `chunking/` is a pure function
- `embeddings`: text to a 384-number vector
- `retrieval`: finds the chunks nearest to a question
- `llm`: the `LlmProvider` interface and its Gemini version
- `ask`: builds the prompt and returns the answer with sources
- `eval`: scores retrieval against a fixed set of questions

Layers inside a module: **controller** (HTTP and validation) → **service** (logic) → **repository** (SQL). SQL for app data stays in repositories.

## Data

- `videos`: id, youtube_id (unique), title
- `chunks`: video_id, position, start_sec, end_sec, content, embedding `VECTOR(384)`

Deleting a video deletes its chunks. Adding the same video again replaces them.

## API

- `GET /api/videos` lists videos
- `POST /api/videos` `{ youtubeId }` ingests one
- `POST /api/ask` `{ videoId, question }` returns `{ answer, sources[] }`

Errors: 400 bad input, 404 unknown video, 422 no captions, 502 Gemini failed. With no Gemini key, `answer` is null and the sources are still returned.

## Decisions

- **pgvector, not a separate vector database.** Text, times and vectors stay in one place and save in one transaction.
- **No vector index yet.** One video is a few hundred rows at most, so an exact scan is fast. HNSW is faster at scale but approximate.
- **Local embeddings.** Free, no rate limit, and repeatable for the eval. Cost: a small model, English only, and it cuts off long inputs, so chunk size matters.
- **Chunks are whole caption segments with some overlap.** Keeps timestamps exact, and an answer on a chunk border isn't lost.
- **`LlmProvider` interface.** Tests use a fake model, and changing provider touches one file.
- **Ingest runs inside the request.** Simple, but slow for very long videos. A job queue is the next step if that hurts.

## Evaluation

30 questions drafted with AI from the transcript. A person is still checking them. Each with the time range of its answer.

- **Hit@k:** did a chunk in the top k overlap that range by at least half of the shorter one?
- **MRR:** the average of 1 / rank of the first such chunk, with 0 for a miss.
- **Answer correctness:** marked by hand from the saved answers. Not measured yet.

Retrieval is scored apart from answers, so a wrong answer can be traced to the search or to the model.

### Results (26 Dec 2026)

One 27-minute video, 30 questions, 150-word chunks: hit@1 0.53, hit@3 0.77, hit@5 0.90 (27 of 30), MRR 0.67. The misses are explained in the README.

Two things changed after the first run, which got hit@5 0.93 (28 of 30):

- It used the auto-generated captions by mistake, because yt-dlp saves both tracks and the code picked the wrong file. Now the uploader's own captions come first. This gave 27 of 30.
- Any overlap counted as a hit, even under 0.1 seconds. The half rule is stricter. hit@5 stayed at 27 of 30, but hit@1 fell from 0.67 to 0.53.

`npm --prefix api run eval:chunking` compares sizes:

| Words per chunk | hit@1 | hit@5 | MRR | Transcript in the top 5 |
| --- | --- | --- | --- | --- |
| 50 | 0.60 | 0.83 | 0.69 | 4% |
| 100 | 0.47 | 0.90 | 0.62 | 9% |
| 150 | 0.53 | 0.90 | 0.67 | 14% |
| 250 | 0.33 | 0.83 | 0.51 | 24% |

One question is 0.03, so 50, 100 and 150 are too close to call. 150 stays: picking a winner on the same 30 questions would only fit the test. 250 did worse at putting the right chunk first, and the model cuts off long inputs, which may be why.

## Known limits

- Auto-captions get names and technical words wrong, and the search inherits that.
- Questions needing the whole video ("summarise it") don't suit top-5 retrieval.
- Search returns up to five chunks, even when the video doesn't answer the question.
- Hit@k only knows one time range per question, so a second moment that also has the answer counts as a miss.
- Hit@k uses a chunk's start and end time, so a silent gap inside a chunk counts as covered.
- No login or rate limit, so the API listens on localhost only.
