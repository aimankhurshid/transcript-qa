import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { AskService } from '../ask/ask.service.js';
import { LlmProvider } from '../llm/llm.provider.js';
import { RetrievalService, TOP_K } from '../retrieval/retrieval.service.js';
import { VideosRepository } from '../videos/videos.repository.js';
import { firstHitRank, hitRate, mrr } from './metrics.js';

interface EvalQuestion {
  question: string;
  /** Where in the video the answer is. */
  startSec: number;
  endSec: number;
  expectedAnswer: string;
}

// npm run eval            retrieval only, no LLM calls
// npm run eval -- --ask   also saves the answers, for marking by hand
const withAnswers = process.argv.includes('--ask');
const dir = join(process.cwd(), '..', 'eval');
const { youtubeId, questions } = JSON.parse(
  await readFile(join(dir, 'questions.json'), 'utf8'),
) as { youtubeId: string; questions: EvalQuestion[] };
if (!questions.length) throw new Error('eval/questions.json has no questions yet');

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
try {
  if (withAnswers && !app.get(LlmProvider).isConfigured()) {
    throw new Error('--ask needs GEMINI_API_KEY and GEMINI_MODEL in api/.env');
  }
  const video = (await app.get(VideosRepository).findAll()).find((v) => v.youtubeId === youtubeId);
  if (!video) throw new Error(`Video ${youtubeId} is not ingested`);

  const rows = [];
  for (const q of questions) {
    // One search per question, so the rank and the answer use the same chunks.
    const { answer, sources } = withAnswers
      ? await app.get(AskService).ask(video.id, q.question)
      : {
          answer: undefined,
          sources: await app.get(RetrievalService).search(video.id, q.question),
        };
    const rank = firstHitRank(sources, q);
    rows.push({
      ...q,
      rank,
      answer,
      correct: null,
      // kept so a miss can be looked at later
      found: sources.map(({ startSec, endSec, score, content }) => ({ startSec, endSec, score, content })),
    });
    console.log(`${rank ? `rank ${rank}` : 'MISS  '}  ${q.question}`);
  }

  const ranks = rows.map((r) => r.rank);
  const summary = {
    questions: rows.length,
    hitAt1: hitRate(ranks, 1),
    hitAt3: hitRate(ranks, 3),
    [`hitAt${TOP_K}`]: hitRate(ranks, TOP_K),
    mrr: mrr(ranks),
  };
  console.log(summary);

  await mkdir(join(dir, 'results'), { recursive: true });
  const file = join(dir, 'results', `${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  await writeFile(file, JSON.stringify({ youtubeId, summary, rows }, null, 2));
  console.log(`saved ${file}`);
} finally {
  await app.close();
}
