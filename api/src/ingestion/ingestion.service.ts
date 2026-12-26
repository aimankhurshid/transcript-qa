import { Injectable, Logger } from '@nestjs/common';
import { EmbeddingsService } from '../embeddings/embeddings.service.js';
import { YoutubeTranscriptService } from '../transcripts/youtube-transcript.service.js';
import { VideosRepository } from '../videos/videos.repository.js';
import { chunkSegments } from './chunking/chunker.js';

// Starting values. The eval decides whether they stay.
const CHUNKING = { maxWords: 150, overlapWords: 30 };

/** captions -> chunks -> embeddings -> database */
@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly transcripts: YoutubeTranscriptService,
    private readonly embeddings: EmbeddingsService,
    private readonly videos: VideosRepository,
  ) {}

  async ingest(youtubeId: string) {
    const { title, segments } = await this.transcripts.fetch(youtubeId);
    const chunks = chunkSegments(segments, CHUNKING);
    const vectors = await this.embeddings.embed(chunks.map((c) => c.content));

    const video = await this.videos.saveWithChunks(
      { youtubeId, title },
      chunks.map((chunk, i) => ({ ...chunk, embedding: vectors[i] })),
    );
    this.logger.log(`${youtubeId}: ${segments.length} segments, ${chunks.length} chunks`);
    return { ...video, chunkCount: chunks.length };
  }
}
