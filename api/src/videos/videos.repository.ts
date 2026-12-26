import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';

export interface Video {
  id: number;
  youtubeId: string;
  title: string;
}

export interface NewChunk {
  startSec: number;
  endSec: number;
  content: string;
  embedding: number[];
}

@Injectable()
export class VideosRepository {
  constructor(private readonly db: DatabaseService) {}

  findAll() {
    return this.db.query<Video>(
      'SELECT id, youtube_id AS "youtubeId", title FROM videos ORDER BY created_at DESC',
    );
  }

  /** Ingesting a video again replaces its chunks. */
  saveWithChunks(video: Omit<Video, 'id'>, chunks: NewChunk[]): Promise<Video> {
    return this.db.transaction(async (client) => {
      const { rows } = await client.query<Video>(
        `INSERT INTO videos (youtube_id, title) VALUES ($1, $2)
         ON CONFLICT (youtube_id) DO UPDATE SET title = EXCLUDED.title
         RETURNING id, youtube_id AS "youtubeId", title`,
        [video.youtubeId, video.title],
      );
      const saved = rows[0];
      await client.query('DELETE FROM chunks WHERE video_id = $1', [saved.id]);
      for (const [position, c] of chunks.entries()) {
        await client.query(
          `INSERT INTO chunks (video_id, position, start_sec, end_sec, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [saved.id, position, c.startSec, c.endSec, c.content, JSON.stringify(c.embedding)],
        );
      }
      return saved;
    });
  }
}
