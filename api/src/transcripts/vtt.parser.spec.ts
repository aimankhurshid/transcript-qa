import { parseVtt } from './vtt.parser.js';

describe('parseVtt', () => {
  it('reads times and text', () => {
    const vtt = 'WEBVTT\n\n01:00:01.500 --> 01:00:03.000 align:start\nhello &amp; welcome\n';
    expect(parseVtt(vtt)).toEqual([
      { startSec: 3601.5, endSec: 3603, text: 'hello & welcome' },
    ]);
  });

  it('decodes quotes and apostrophes', () => {
    const vtt = '00:00.000 --> 00:01.000\nit&#39;s a &quot;heap&quot;';
    expect(parseVtt(vtt)[0].text).toBe('it\'s a "heap"');
  });

  it('drops lines repeated by scrolling auto-captions', () => {
    const vtt = [
      'WEBVTT',
      '00:00:00.000 --> 00:00:02.000\nso<00:00:00.500><c> today</c>',
      '00:00:02.000 --> 00:00:02.010\nso today',
      '00:00:02.010 --> 00:00:04.000\nso today\nwe learn trees',
    ].join('\n\n');
    expect(parseVtt(vtt).map((s) => s.text)).toEqual(['so today', 'we learn trees']);
  });

  it('keeps a repeated line that is a new reply', () => {
    const vtt = [
      '00:00.000 --> 00:02.000\n- Did it work?\n- No.',
      '00:02.000 --> 00:04.000\n- Should we retry?\n- No.',
    ].join('\n\n');
    expect(parseVtt(vtt)[1].text).toBe('- Should we retry? - No.');
  });

  it('keeps the same caption when it comes back after a gap', () => {
    const vtt = '00:00.000 --> 00:01.000\n[Music]\n\n00:12.000 --> 00:13.000\n[Music]';
    expect(parseVtt(vtt).map((s) => s.startSec)).toEqual([0, 12]);
  });

  it('keeps a full caption that is said twice in a row', () => {
    const vtt = '00:00.000 --> 00:02.000\nNo.\n\n00:02.000 --> 00:04.000\nNo.';
    expect(parseVtt(vtt).map((s) => s.startSec)).toEqual([0, 2]);
  });

  it('treats a repeat of exactly 50 ms as scrolling', () => {
    const vtt = '00:00.000 --> 00:01.000\nNo.\n\n00:01.000 --> 00:01.050\nNo.';
    expect(parseVtt(vtt)).toHaveLength(1);
  });

  it('skips comments and accepts extra spaces around the arrow', () => {
    const vtt = 'NOTE\n00:00.000 --> 00:01.000\ndraft\n\n00:01.000  -->  00:02.000\nhello';
    expect(parseVtt(vtt)).toEqual([{ startSec: 1, endSec: 2, text: 'hello' }]);
  });
});
