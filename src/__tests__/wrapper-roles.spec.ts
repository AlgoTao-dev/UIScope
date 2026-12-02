import { describe, expect, it } from 'vitest';
import { analyzeFileFacets } from '../scan/facet-analyze.js';
import type { ComponentTreeNode } from '../types.js';
import { mergeConfig, DEFAULT_CONFIG } from '../config/load-config.js';

describe('consumer wrapper roles', () => {
  it('counts FlowWorkbenchFilter as filter role', () => {
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'Bar.vue',
      children: [
        {
          kind: 'unknown',
          name: 'FlowWorkbenchFilter',
          attrs: { class: 'flow-wb-filter' },
          children: [
            { kind: 'library', name: 'Input', children: [] },
            { kind: 'unknown', name: 'SiteButton', children: [] },
          ],
        },
      ],
    };
    const config = mergeConfig(DEFAULT_CONFIG, {
      consumerWrapperTags: ['FlowWorkbenchFilter', 'SiteButton'],
    });
    const report = analyzeFileFacets('Bar.vue', tree, undefined, config);
    const filterFacet = report.facets.find((f) => f.kind === 'filter-bar');
    expect(filterFacet).toBeDefined();
    expect((filterFacet?.stats.roles.filter ?? 0) + (filterFacet?.stats.interactiveControls ?? 0)).toBeGreaterThan(0);
  });
});