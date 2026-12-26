/** The app depends on this, not on Gemini, so the model can be swapped or faked. */
export abstract class LlmProvider {
  /** False when no key or model is set. */
  abstract isConfigured(): boolean;
  abstract generate(prompt: string): Promise<string>;
}
