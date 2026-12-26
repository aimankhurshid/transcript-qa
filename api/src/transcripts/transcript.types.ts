/** One caption line with its time in the video. */
export interface TranscriptSegment {
  startSec: number;
  endSec: number;
  text: string;
}
