import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module.js';
import { TranscriptsModule } from '../transcripts/transcripts.module.js';
import { VideosModule } from '../videos/videos.module.js';
import { IngestionController } from './ingestion.controller.js';
import { IngestionService } from './ingestion.service.js';

@Module({
  imports: [TranscriptsModule, EmbeddingsModule, VideosModule],
  controllers: [IngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}
