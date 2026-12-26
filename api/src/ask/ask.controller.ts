import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AskDto } from './ask.dto.js';
import { AskService } from './ask.service.js';

@Controller('ask')
export class AskController {
  constructor(private readonly askService: AskService) {}

  @Post()
  @HttpCode(200)
  ask(@Body() body: AskDto) {
    return this.askService.ask(body.videoId, body.question);
  }
}
