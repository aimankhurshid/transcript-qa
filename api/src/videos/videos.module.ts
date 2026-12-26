import { Module } from '@nestjs/common';
import { VideosController } from './videos.controller.js';
import { VideosRepository } from './videos.repository.js';

@Module({
  controllers: [VideosController],
  providers: [VideosRepository],
  exports: [VideosRepository],
})
export class VideosModule {}
