import { describe, expect, it } from 'vitest';
import { analyzeTemplateHints } from '../scan/template-hints.js';

describe('analyzeTemplateHints', () => {
  it('detects v-for on list-like tags', () => {
    const hints = analyzeTemplateHints(`
      <ul>
        <li v-for="item in items" :key="item.id">{{ item.name }}</li>
      </ul>
    `);
    expect(hints.vForCount).toBe(1);
    expect(hints.vForOnRepeatableTags).toBe(1);
  });

  it('detects static chinese placeholder', () => {
    const hints = analyzeTemplateHints(`<input placeholder="请输入关键词" />`);
    expect(hints.staticChineseLiterals.length).toBeGreaterThan(0);
  });
});