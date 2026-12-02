import { describe, expect, it } from 'vitest';
import { analyzeFileFacets } from '../scan/facet-analyze.js';
import type { ComponentTreeNode } from '../types.js';

describe('analyzeFileFacets', () => {
  it('detects filter-bar facet with multiple inputs', () => {
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'Filter.vue',
      children: [
        {
          kind: 'html',
          name: 'div',
          attrs: { class: 'flow-wb-filter' },
          children: [
            { kind: 'library', name: 'Input', children: [] },
            { kind: 'library', name: 'Select', children: [] },
            { kind: 'library', name: 'Button', children: [] },
          ],
        },
      ],
    };
    const report = analyzeFileFacets('Filter.vue', tree);
    expect(report.facetCount).toBeGreaterThanOrEqual(1);
    expect(report.facets.some((f) => f.kind === 'filter-bar')).toBe(true);
  });

  it('detects list templating from repeated siblings', () => {
    const item = (i: number): ComponentTreeNode => ({
      kind: 'html',
      name: 'li',
      attrs: { class: 'list-item card-row' },
      children: [
        { kind: 'library', name: 'Icon', children: [] },
        { kind: 'html', name: 'span', children: [] },
      ],
    });
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'List.vue',
      children: [
        {
          kind: 'html',
          name: 'ul',
          attrs: { class: 'index-list' },
          children: [item(0), item(1), item(2), item(3)],
        },
      ],
    };
    const report = analyzeFileFacets('List.vue', tree);
    const listFacet = report.facets.find((f) => f.kind === 'list-region');
    expect(listFacet).toBeDefined();
    expect(listFacet?.templateSignals.some((s) => s.kind === 'repeated-sibling')).toBe(true);
  });
});