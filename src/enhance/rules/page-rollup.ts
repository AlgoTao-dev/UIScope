import type { FacetKind, UxFinding } from '../../types.js';
import { DEFAULT_WORKBENCH_EXPECTATIONS } from '../workbench-defaults.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';

function facetKindsUnderPath(facetReports: EnhanceContext['facetReports'], pathIncludes: string): Set<FacetKind> {
  const kinds = new Set<FacetKind>();
  for (const fr of facetReports) {
    if (!fr.file.replace(/\\/g, '/').includes(pathIncludes)) continue;
    for (const f of fr.facets) kinds.add(f.kind);
  }
  return kinds;
}

function mergeExpectations(ctx: EnhanceContext) {
  const custom = ctx.config.enhancements?.workbenchExpectations ?? [];
  const byPath = new Map<string, (typeof DEFAULT_WORKBENCH_EXPECTATIONS)[0]>();
  for (const d of DEFAULT_WORKBENCH_EXPECTATIONS) byPath.set(d.pathIncludes, d);
  for (const c of custom) {
    const prev = byPath.get(c.pathIncludes);
    byPath.set(c.pathIncludes, {
      pathIncludes: c.pathIncludes,
      requireFacetKinds: c.requireFacetKinds,
      label: c.label ?? prev?.label ?? c.pathIncludes,
    });
  }
  return [...byPath.values()];
}

export function runPageRollup(ctx: EnhanceContext): UxFinding[] {
  const findings: UxFinding[] = [];
  const expectations = mergeExpectations(ctx);

  for (const exp of expectations) {
    const kinds = facetKindsUnderPath(ctx.facetReports, exp.pathIncludes);
    if (!kinds.size) continue;

    for (const required of exp.requireFacetKinds) {
      if (kinds.has(required)) continue;
      if (!isRuleEnabled(ctx.rulePack, 'workbench-expectation-miss')) continue;
      findings.push({
        id: `page-rollup:expect:${exp.pathIncludes}:${required}`,
        enhancement: 'page-rollup',
        ruleId: 'workbench-expectation-miss',
        severity: 'warn',
        file: exp.pathIncludes,
        message: `路径含 \`${exp.pathIncludes}\` 的工作台缺少切面 kind \`${required}\`（${exp.label}）`,
        evidence: { required, found: [...kinds] },
        optimization: {
          id: `add-facet-${required}`,
          title: `补齐 ${required}`,
          description: `按 ${exp.label} 规范增加对应区域组件。`,
          selectable: true,
        },
      });
    }

    if (
      isRuleEnabled(ctx.rulePack, 'workbench-filter-without-list')
      && kinds.has('filter-bar')
      && !kinds.has('list-region')
    ) {
      findings.push({
        id: `page-rollup:filter-without-list:${exp.pathIncludes}`,
        enhancement: 'page-rollup',
        ruleId: 'workbench-filter-without-list',
        severity: 'suggest',
        file: exp.pathIncludes,
        message: `${exp.label}：有 filter-bar 但路径下未见 list-region`,
        evidence: { facetKinds: [...kinds] },
        optimization: {
          id: 'add-workbench-list',
          title: '补齐列表/工作台主体',
          description: '参考 *Workbench.vue：筛选条 + 列表区成对出现。',
          selectable: true,
        },
      });
    }
  }

  return findings;
}