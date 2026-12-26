import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

export interface RetrievedChunk {
  id: number;
  startSec: number;
  endSec: number;
  content: string;
  /** Cosine similarity. 1 means same direction, higher is closer. */
  score: number;
}

@Injectable()
export class ChunksRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * The chunks of one video closest in meaning to the question, best first.
   * `<=>` is pgvector's cosine distance (0 = same), so score is 1 - distance.
   */
  findNearest(videoId: number, embedding: number[], limit: number) {
    return this.db.query<RetrievedChunk>(
      `SELECT id,
              start_sec AS "startSec",
              end_sec   AS "endSec",
              content,
              1 - (embedding <=> $1::vector) AS score
       FROM chunks
       WHERE video_id = $2
       ORDER BY embedding <=> $1::vector, position
       LIMIT $3`,
      [JSON.stringify(embedding), videoId, limit],
    );
  }
}
