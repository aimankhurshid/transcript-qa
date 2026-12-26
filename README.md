# Transcript Q&A

Search a long YouTube video by meaning. Ask a question and get the closest moments in the transcript, each with a link to that time in the video.

![Search results with links to the moments in the video](docs/screenshot.png)

**Stack:** NestJS, React, TypeScript, PostgreSQL + pgvector, and a local embedding model (all-MiniLM-L6-v2). Built with AI coding tools.

**Status:** search works and is measured below. Written answers through Gemini are optional: the code is there, but it has only been tested with fake replies, never with the real model. Without a key the app shows the search results.

How it works and why: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## How good is the search?

30 questions on one 27-minute video ([Transformers, the tech behind LLMs](https://www.youtube.com/watch?v=wjZofJX0v4M) by 3Blue1Brown). A question counts as found if a top result and the time where the answer is said overlap by at least half of the shorter one.

| Measure | Result |
| --- | --- |
| Found in the top 1 | 16 of 30 |
| Found in the top 3 | 23 of 30 |
| Found in the top 5 | 27 of 30 |
| MRR (average of 1 / rank of the first hit, 0 for a miss) | 0.67 |

The three misses:

- **"Why is the P in GPT there?"** A real miss. None of the five results explains it.
- **"What small pieces does the model cut its input into?"** Search returned a later moment (12:16) that also explains tokens.
- **"How many parameters are in GPT-3?"** Search returned a later moment (11:02) that also says 175 billion.

The last two still count as misses, because the score only accepts the time written down before the run.

This is a small test: one video, and questions drafted with AI and still being checked by a person. It measures search, not written answers.

## Run it

Needs Node 20.19+, PostgreSQL with pgvector, and yt-dlp. `scripts/db.sh` expects Homebrew's postgresql@14; set `PGBIN` for another install.

```bash
npm --prefix api ci --legacy-peer-deps
npm --prefix web ci
cp api/.env.example api/.env   # works as is; a Gemini key and model are optional
npm run db:start               # its own Postgres on port 5433
npm run db:migrate
npm run api                    # http://localhost:3000/api
npm run web                    # http://localhost:5173, in a second terminal
```

The first question or video downloads the embedding model (about 25 MB).

## Tests and eval

```bash
npm test
npm run eval                               # search scores; add the video above in the app first
npm --prefix api run eval:chunking         # compares chunk sizes
npm --prefix api run eval -- --ask         # also saves Gemini answers (needs GEMINI_API_KEY and GEMINI_MODEL)
```
