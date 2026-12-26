import { Controller, Get } from '@nestjs/common';
import { VideosRepository } from './videos.repository.js';

@Controller('videos')
export class VideosController {
  constructor(private readonly videos: VideosRepository) {}

  @Get()
  list() {
    return this.videos.findAll();
  }
}
