import { AskService } from './ask.service.js';

const chunk = { id: 7, startSec: 60, endSec: 90, content: 'a heap is a tree', score: 0.8 };

function setup(chunks: (typeof chunk)[], configured = true) {
  const llm = { isConfigured: () => configured, generate: vi.fn().mockResolvedValue('A tree [1].') };
  const retrieval = { search: vi.fn().mockResolvedValue(chunks) };
  return { llm, service: new AskService(retrieval as never, llm) };
}

describe('AskService', () => {
  it('gives the retrieved chunks to the model and returns them as sources', async () => {
    const { llm, service } = setup([chunk]);
    expect(await service.ask(1, 'what is a heap?')).toEqual({
      answer: 'A tree [1].',
      sources: [chunk],
    });
    expect(llm.generate.mock.calls[0][0]).toContain('[1] a heap is a tree');
  });

  it('still returns the sources when no model is set up', async () => {
    const { llm, service } = setup([chunk], false);
    expect(await service.ask(1, 'x?')).toEqual({ answer: null, sources: [chunk] });
    expect(llm.generate).not.toHaveBeenCalled();
  });

  it('answers 404 for a video that is not saved', async () => {
    const { llm, service } = setup([]);
    await expect(service.ask(1, 'x?')).rejects.toThrow('Video not found');
    expect(llm.generate).not.toHaveBeenCalled();
  });
});
