import { describe, expect, it } from 'vitest';
import { parseEnhanceCliArgs, resolveEnhancements } from '../enhance/resolve-enhancements.js';

describe('resolveEnhancements', () => {
  it('always includes core-ux for ux mode', () => {
    const ids = resolveEnhancements({ mode: 'ux', cliEnhance: ['feedback-states'] });
    expect(ids[0]).toBe('core-ux');
    expect(ids).toContain('feedback-states');
  });

  it('skips enhancements for styles-only mode', () => {
    expect(resolveEnhancements({ mode: 'styles' })).toEqual([]);
  });

  it('parses comma-separated --enhance', () => {
    const { ids, all, invalid } = parseEnhanceCliArgs(['feedback-states,page-rollup', 'all']);
    expect(ids).toEqual(['feedback-states', 'page-rollup']);
    expect(all).toBe(true);
    expect(invalid).toEqual([]);
  });
});