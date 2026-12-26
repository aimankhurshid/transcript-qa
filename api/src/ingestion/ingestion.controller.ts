import { Body, Controller, Post } from '@nestjs/common';
import { IngestVideoDto } from './ingest-video.dto.js';
import { IngestionService } from './ingestion.service.js';

@Controller('videos')
export class IngestionController {
  constructor(private readonly ingestion: IngestionService) {}

  @Post()
  ingest(@Body() body: IngestVideoDto) {
    return this.ingestion.ingest(body.youtubeId);
  }
}
