import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';

env.cacheDir = join(process.cwd(), '..', '.models');

const MODEL = 'Xenova/all-MiniLM-L6-v2';
const BATCH_SIZE = 32;

/**
 * Turns text into 384 numbers. Runs locally, so it's free and gives the same
 * result every time. Chunks and questions must use the same model.
 */
@Injectable()
export class EmbeddingsService {
  private model?: Promise<FeatureExtractionPipeline>;

  async embed(texts: string[]): Promise<number[][]> {
    // loaded on first use; the model is about 25 MB
    this.model ??= pipeline('feature-extraction', MODEL, { dtype: 'q8' }).catch((error) => {
      this.model = undefined; // so the next request tries again
      throw error;
    });
    const model = await this.model;

    const vectors: number[][] = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const output = await model(texts.slice(i, i + BATCH_SIZE), {
        pooling: 'mean',
        normalize: true,
      });
      vectors.push(...(output.tolist() as number[][]));
    }
    return vectors;
  }
}
