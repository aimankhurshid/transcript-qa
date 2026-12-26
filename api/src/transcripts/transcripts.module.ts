import { Module } from '@nestjs/common';
import { YoutubeTranscriptService } from './youtube-transcript.service.js';

@Module({
  providers: [YoutubeTranscriptService],
  exports: [YoutubeTranscriptService],
})
export class TranscriptsModule {}
