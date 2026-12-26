import { captionFiles } from './youtube-transcript.service.js';

describe('captionFiles', () => {
  it("puts the uploader's captions before the auto-generated track", () => {
    expect(captionFiles(['x.en-orig.vtt', 'x.en.vtt'])).toEqual(['x.en.vtt', 'x.en-orig.vtt']);
  });

  it('uses the auto-generated track when it is the only one', () => {
    expect(captionFiles(['x.en-orig.vtt', 'notes.txt'])).toEqual(['x.en-orig.vtt']);
  });

  it('finds nothing when there are no captions', () => {
    expect(captionFiles([])).toEqual([]);
  });
});
