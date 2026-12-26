import { Module } from '@nestjs/common';
import { GeminiProvider } from './gemini.provider.js';
import { LlmProvider } from './llm.provider.js';

@Module({
  providers: [{ provide: LlmProvider, useClass: GeminiProvider }],
  exports: [LlmProvider],
})
export class LlmModule {}
