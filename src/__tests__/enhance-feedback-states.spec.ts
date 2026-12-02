import { describe, expect, it } from 'vitest';
import type { ComponentTreeNode, FileFacetReport } from '../types.js';
import { runFeedbackStates } from '../enhance/rules/feedback-states.js';
import { DEFAULT_CONFIG } from '../config/load-config.js';
import { DEFAULT_UX_RULE_PACK } from '../enhance/ux-rule-pack.js';
import { dirHasFeedbackCoverage } from '../enhance/dir-utils.js';

describe('runFeedbackStates', () => {
  it('suggests feedback when list-region without Empty/Spin', () => {
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'List.vue',
      children: [{ kind: 'library', name: 'Table', children: [] }],
    };
    const facetReports: FileFacetReport[] = [
      {
        file: 'List.vue',
        facetCount: 1,
        avgTemplatingRate: 0,
        facets: [
          {
            id: 'root',
            anchorNode: 'root:List.vue',
            kind: 'list-region',
            layoutHints: ['list'],
            depth: 0,
            stats: { nodes: 8, interactiveControls: 0, roles: { list: 1 } },
            templatingRate: 0,
            templateSignals: [],
          },
        ],
      },
    ];
    const findings = runFeedbackStates({
      cwd: '/',
      config: DEFAULT_CONFIG,
      trees: [{ file: 'List.vue', usesLibrary: true, importSources: [], tree }],
      facetReports,
      rulePack: DEFAULT_UX_RULE_PACK,
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('list-missing-feedback');
  });

  it('passes when SiteEmpty present', () => {
    const tree: ComponentTreeNode = {
      kind: 'root',
      name: 'List.vue',
      children: [
        { kind: 'library', name: 'Table', children: [] },
        { kind: 'unknown', name: 'SiteEmpty', children: [] },
      ],
    };
    const facetReports: FileFacetReport[] = [
      {
        file: 'List.vue',
        facetCount: 1,
        avgTemplatingRate: 0,
        facets: [
          {
            id: 'root',
            anchorNode: 'root:List.vue',
            kind: 'list-region',
            layoutHints: ['list'],
            depth: 0,
            stats: { nodes: 10, interactiveControls: 0, roles: { list: 1 } },
            templatingRate: 0,
            templateSignals: [],
          },
        ],
      },
    ];
    const findings = runFeedbackStates({
      cwd: '/',
      config: DEFAULT_CONFIG,
      trees: [{ file: 'List.vue', usesLibrary: true, importSources: [], tree }],
      facetReports,
      rulePack: DEFAULT_UX_RULE_PACK,
    });
    expect(findings).toHaveLength(0);
  });

  it('dir sibling EmptyState satisfies coverage', () => {
    const trees = [
      {
        file: '/app/exmarket/ExMarketWorkbench.vue',
        usesLibrary: true,
        importSources: [],
        tree: { kind: 'root' as const, name: 'W.vue', children: [] },
      },
      {
        file: '/app/exmarket/ExMarketEmptyState.vue',
        usesLibrary: true,
        importSources: [],
        tree: {
          kind: 'root' as const,
          name: 'E.vue',
          children: [{ kind: 'unknown' as const, name: 'SiteEmpty', children: [] }],
        },
      },
    ];
    expect(dirHasFeedbackCoverage(trees, trees[0].file, new Set(['SiteEmpty']))).toBe(true);
  });
});