import { Injectable, NotFoundException } from '@nestjs/common';
import { LlmProvider } from '../llm/llm.provider.js';
import type { RetrievedChunk } from '../retrieval/chunks.repository.js';
import { RetrievalService } from '../retrieval/retrieval.service.js';
import { buildPrompt } from './prompt.js';

export interface Answer {
  /** null when no language model is set up. The sources still answer "where". */
  answer: string | null;
  /** sources[0] is what [1] in the answer points to. */
  sources: RetrievedChunk[];
}

@Injectable()
export class AskService {
  constructor(
    private readonly retrieval: RetrievalService,
    private readonly llm: LlmProvider,
  ) {}

  async ask(videoId: number, question: string): Promise<Answer> {
    const sources = await this.retrieval.search(videoId, question);
    // a saved video always has chunks, so no rows means there is no such video
    if (!sources.length) throw new NotFoundException('Video not found');
    if (!this.llm.isConfigured()) return { answer: null, sources };
    return { answer: await this.llm.generate(buildPrompt(question, sources)), sources };
  }
}
