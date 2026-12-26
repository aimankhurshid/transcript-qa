import { Injectable } from '@nestjs/common';
import { EmbeddingsService } from '../embeddings/embeddings.service.js';
import { ChunksRepository } from './chunks.repository.js';

export const TOP_K = 5;

@Injectable()
export class RetrievalService {
  constructor(
    private readonly embeddings: EmbeddingsService,
    private readonly chunks: ChunksRepository,
  ) {}

  async search(videoId: number, question: string, limit = TOP_K) {
    const [embedding] = await this.embeddings.embed([question]);
    return this.chunks.findNearest(videoId, embedding, limit);
  }
}
