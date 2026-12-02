import { describe, expect, it } from 'vitest';
import { analyzeFileFacets } from '../scan/facet-analyze.js';
import type { ComponentTreeNode } from '../types.js';
import { runCoreUx } from '../enhance/rules/core-ux.js';
import { DEFAULT_CONFIG, mergeConfig } from '../config/load-config.js';
import { DEFAULT_UX_RULE_PACK } from '../enhance/ux-rule-pack.js';

function ctx(file: string, tree: ComponentTreeNode) {
  const config = mergeConfig(DEFAULT_CONFIG, {
    consumerWrapperTags: ['SiteButton', 'SiteEmpty'],
  });
  const facets = analyzeFileFacets(file, tree, undefined, config);
  return {
    cwd: '/',
    config,
    trees: [{ file, usesLibrary: true, importSources: [], tree }],
    facetReports: [facets],
    rulePack: DEFAULT_UX_RULE_PACK,
  };
}

describe('runCoreUx', () => {
  it('warns filter-bar without button when only inputs present', () => {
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
          ],
        },
      ],
    };
    const findings = runCoreUx(ctx('Filter.vue', tree));
    expect(findings.some((f) => f.ruleId === 'filter-bar-missing-action')).toBe(true);
  });

  it('does not warn filter-bar-no-input for empty state with SiteButton only', () => {
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'ExMarketEmptyState.vue',
      children: [
        {
          kind: 'unknown',
          name: 'SiteEmpty',
          children: [
            {
              kind: 'html',
              name: 'div',
              attrs: { class: 'exm-empty__actions' },
              children: [
                {
                  kind: 'unknown',
                  name: 'SiteButton',
                  attrs: { class: 'flow-wb-filter__clear' },
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    };
    const findings = runCoreUx(ctx('ExMarketEmptyState.vue', tree));
    expect(findings.some((f) => f.ruleId === 'filter-bar-no-input')).toBe(false);
  });
});