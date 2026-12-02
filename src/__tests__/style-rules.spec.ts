import { describe, expect, it } from 'vitest';
import { matchLibraryClassesInSelector } from '../manifest/library-style-classes.js';
import { analyzeStyleOverrides } from '../scan/style-rules.js';

describe('matchLibraryClassesInSelector', () => {
  it('matches manifest classes only', () => {
    expect(matchLibraryClassesInSelector('.btn-primary:hover')).toEqual(['btn-primary']);
    expect(matchLibraryClassesInSelector('.ui-btn.btn')).toEqual(['btn']);
    expect(matchLibraryClassesInSelector('.not-ocp')).toEqual([]);
  });
});

describe('analyzeStyleOverrides', () => {
  it('warns when count exceeds threshold', () => {
    const map = new Map<string, Array<{ file: string; selector: string }>>();
    map.set('btn', [
      { file: 'a.vue', selector: '.btn' },
      { file: 'b.vue', selector: '.btn' },
      { file: 'c.vue', selector: '.x .btn' },
      { file: 'd.css', selector: '.btn-primary' },
    ]);
    const { warnings } = analyzeStyleOverrides(map, 3);
    expect(warnings.some((w) => w.includes('.btn'))).toBe(true);
  });
});