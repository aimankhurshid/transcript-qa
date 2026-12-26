import { BadGatewayException } from '@nestjs/common';
import { GeminiProvider } from './gemini.provider.js';

const provider = new GeminiProvider({ get: () => 'test' } as never);
const reply = (body: string, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));

describe('GeminiProvider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the text of the reply', async () => {
    reply(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'A tree [1].' }] } }] }));
    expect(await provider.generate('x')).toBe('A tree [1].');
  });

  it('gives a 502 when Gemini cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(provider.generate('x')).rejects.toThrow(BadGatewayException);
  });

  it.each([
    ['an error status', '{}', 429],
    ['a reply that is not JSON', '<html>', 200],
    ['a reply without text', '{}', 200],
    ['a null reply', 'null', 200],
    ['a reply with odd parts', '{"candidates":[{"content":{"parts":{}}}]}', 200],
  ])('gives a 502 for %s', async (_name, body, status) => {
    reply(body, status);
    await expect(provider.generate('x')).rejects.toThrow(BadGatewayException);
  });
});
