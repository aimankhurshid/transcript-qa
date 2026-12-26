import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LlmProvider } from './llm.provider.js';

/** The reply comes from outside, so every step is checked. Empty when there is no text. */
function readText(reply: unknown): string {
  const parts = (reply as { candidates?: { content?: { parts?: unknown } }[] } | null)
    ?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p: { text?: unknown } | null) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

@Injectable()
export class GeminiProvider extends LlmProvider {
  constructor(private readonly config: ConfigService) {
    super();
  }

  isConfigured() {
    return Boolean(
      this.config.get<string>('GEMINI_API_KEY') && this.config.get<string>('GEMINI_MODEL'),
    );
  }

  async generate(prompt: string): Promise<string> {
    const key = this.config.get<string>('GEMINI_API_KEY');
    const model = this.config.get<string>('GEMINI_MODEL');
    if (!key || !model) {
      throw new ServiceUnavailableException('Set GEMINI_API_KEY and GEMINI_MODEL in api/.env');
    }

    const text = readText(await this.request(key, model, prompt));
    if (!text) throw new BadGatewayException('Gemini returned no text');
    return text;
  }

  private async request(key: string, model: string, prompt: string): Promise<unknown> {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0 },
        }),
        signal: AbortSignal.timeout(60_000),
      },
    ).catch(() => {
      throw new BadGatewayException('Could not reach Gemini');
    });
    if (!response.ok) {
      throw new BadGatewayException(`Gemini returned ${response.status}`);
    }
    return response.json().catch(() => {
      throw new BadGatewayException('Gemini sent a reply that could not be read');
    });
  }
}
