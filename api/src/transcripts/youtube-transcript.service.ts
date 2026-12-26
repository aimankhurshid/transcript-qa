import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import type { TranscriptSegment } from './transcript.types.js';
import { parseVtt } from './vtt.parser.js';

const run = promisify(execFile);

/**
 * yt-dlp can save two tracks: `<id>.en.vtt`, which is the uploader's own captions
 * when they exist, and `<id>.en-orig.vtt`, which is always auto-generated.
 * Returns them best first.
 */
export function captionFiles(files: string[]): string[] {
  const isMain = (f: string) => f.endsWith('.en.vtt');
  const vtt = files.filter((f) => f.endsWith('.vtt'));
  return [...vtt.filter(isMain), ...vtt.filter((f) => !isMain(f))];
}

/** Gets English captions with the yt-dlp command line tool. No video download. */
@Injectable()
export class YoutubeTranscriptService {
  private readonly logger = new Logger(YoutubeTranscriptService.name);

  async fetch(youtubeId: string): Promise<{ title: string; segments: TranscriptSegment[] }> {
    const dir = await mkdtemp(join(tmpdir(), 'transcript-'));
    try {
      const { stdout } = await run(
        'yt-dlp',
        [
          '--skip-download', '--no-simulate', '--no-warnings',
          '--write-subs', '--write-auto-subs',
          '--sub-langs', 'en,en-orig', '--sub-format', 'vtt',
          '--print', '%(title)s',
          '-o', join(dir, '%(id)s.%(ext)s'),
          `https://www.youtube.com/watch?v=${youtubeId}`,
        ],
        { timeout: 60_000 },
      ).catch((error: Error) => {
        // the raw message holds local paths, so it stays in the log
        this.logger.error(error.message);
        throw new UnprocessableEntityException('Could not get captions for this video');
      });

      let segments: TranscriptSegment[] = [];
      for (const file of captionFiles(await readdir(dir))) {
        segments = parseVtt(await readFile(join(dir, file), 'utf8'));
        if (segments.length) break;
      }
      if (!segments.length) {
        throw new UnprocessableEntityException('This video has no English captions');
      }
      return { title: stdout.trim(), segments };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
}
