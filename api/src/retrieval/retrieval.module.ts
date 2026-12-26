import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module.js';
import { ChunksRepository } from './chunks.repository.js';
import { RetrievalService } from './retrieval.service.js';

@Module({
  imports: [EmbeddingsModule],
  providers: [RetrievalService, ChunksRepository],
  exports: [RetrievalService],
})
export class RetrievalModule {}
