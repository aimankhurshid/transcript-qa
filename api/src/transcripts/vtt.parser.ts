import type { TranscriptSegment } from './transcript.types.js';

const TIMING = /^(?:(\d+):)?(\d{2}):(\d{2}\.\d{3})\s+-->\s+(?:(\d+):)?(\d{2}):(\d{2}\.\d{3})/;

const toSeconds = (h: string | undefined, m: string, s: string) =>
  Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s);

const clean = (line: string) =>
  line
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&(?:#39|apos);/g, "'")
    .replace(/&amp;/g, '&')
    .trim();

/** Scrolling cues follow each other directly. After a longer gap a repeat is new speech. */
const MAX_SCROLL_GAP_MS = 500;
/** YouTube's cues that only repeat a line last 10 ms. A longer one is someone saying it again. */
const MAX_REPEAT_CUE_MS = 50;

const msBetween = (fromSec: number, toSec: number) => Math.round((toSec - fromSec) * 1000);

/** How many lines at the start of `current` were already at the end of `previous`. */
function repeatedLines(previous: string[], current: string[]): number {
  for (let n = Math.min(previous.length, current.length); n > 0; n--) {
    const tail = previous.slice(-n);
    if (tail.every((line, i) => line === current[i])) return n;
  }
  return 0;
}

/**
 * Turns a .vtt caption file into segments.
 * YouTube auto-captions scroll, so each cue repeats the previous line.
 * Lines carried over from the bottom of the previous cue are skipped.
 */
export function parseVtt(vtt: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  let previousLines: string[] = [];
  let previousEnd = 0;

  for (const block of vtt.replace(/\r/g, '').split(/\n\n+/)) {
    if (/^(NOTE|STYLE|REGION)\b/.test(block.trimStart())) continue;
    const lines = block.split('\n');
    const at = lines.findIndex((l) => TIMING.test(l));
    if (at === -1) continue;

    const t = TIMING.exec(lines[at])!;
    const current = lines.slice(at + 1).map(clean).filter(Boolean);
    const startSec = toSeconds(t[1], t[2], t[3]);
    const endSec = toSeconds(t[4], t[5], t[6]);
    const scrolling = msBetween(previousEnd, startSec) <= MAX_SCROLL_GAP_MS;
    const repeated = scrolling ? repeatedLines(previousLines, current) : 0;
    const saidAgain = repeated === current.length && msBetween(startSec, endSec) > MAX_REPEAT_CUE_MS;
    const text = current.slice(saidAgain ? 0 : repeated).join(' ');
    previousLines = current;
    previousEnd = endSec;
    if (!text) continue;

    segments.push({ startSec, endSec, text });
  }
  return segments;
}
