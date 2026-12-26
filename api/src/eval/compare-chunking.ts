import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { EmbeddingsService } from '../embeddings/embeddings.service.js';
import { chunkSegments } from '../ingestion/chunking/chunker.js';
import { YoutubeTranscriptService } from '../transcripts/youtube-transcript.service.js';
import { firstHitRank, hitRate, mrr } from './metrics.js';

// Scores several chunk sizes on the same questions, in memory. The database is not touched.
// Big chunks cover more of the video, so they hit more easily. "read" shows that cost:
// the share of the transcript the model would be given in the top 5.
const SIZES = [
  { maxWords: 50, overlapWords: 10 },
  { maxWords: 100, overlapWords: 20 },
  { maxWords: 150, overlapWords: 30 },
  { maxWords: 250, overlapWords: 50 },
];

const { youtubeId, questions } = JSON.parse(
  await readFile(join(process.cwd(), '..', 'eval', 'questions.json'), 'utf8'),
) as { youtubeId: string; questions: { question: string; startSec: number; endSec: number }[] };

const words = (text: string) => text.split(/\s+/).length;
// Vectors are normalized, so the dot product is the cosine similarity.
const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
try {
  const { segments } = await app.get(YoutubeTranscriptService).fetch(youtubeId);
  const total = segments.reduce((sum, s) => sum + words(s.text), 0);
  const embeddings = app.get(EmbeddingsService);
  // One at a time, like the app does: the quantized model gives slightly different
  // vectors when texts are embedded together in a batch.
  const asked: number[][] = [];
  for (const q of questions) asked.push(...(await embeddings.embed([q.question])));

  const rows = [];
  for (const size of SIZES) {
    const chunks = chunkSegments(segments, size);
    const vectors = await embeddings.embed(chunks.map((c) => c.content));
    const top = asked.map((q) =>
      chunks
        .map((chunk, i) => ({ ...chunk, score: dot(q, vectors[i]) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5),
    );
    const ranks = top.map((chunksFound, i) => firstHitRank(chunksFound, questions[i]));
    const read = top.flat().reduce((sum, c) => sum + words(c.content), 0) / top.length / total;
    rows.push({
      ...size,
      chunks: chunks.length,
      hitAt1: hitRate(ranks, 1).toFixed(2),
      hitAt3: hitRate(ranks, 3).toFixed(2),
      hitAt5: hitRate(ranks, 5).toFixed(2),
      mrr: mrr(ranks).toFixed(2),
      read: read.toFixed(2),
    });
  }
  console.table(rows);
} finally {
  await app.close();
}
