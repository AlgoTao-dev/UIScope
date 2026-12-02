import type { FacetKind, UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';

function isParentChild(a: string, b: string): boolean {
  return a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

export function runFacetHygiene(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'duplicate-facet-kind')) return [];

  const findings: UxFinding[] = [];
  for (const fr of ctx.facetReports) {
    const byKind = new Map<FacetKind, string[]>();
    for (const f of fr.facets) {
      const list = byKind.get(f.kind) ?? [];
      list.push(f.id);
      byKind.set(f.kind, list);
    }
    for (const [kind, ids] of byKind) {
      if (ids.length < 2) continue;
      const siblings = ids.filter((id, i) => !ids.some((other, j) => j !== i && isParentChild(id, other)));
      if (siblings.length < 2) continue;
      /** 文件根切面 `root` 常包容内层同 kind，属分析分层而非重复包装 */
      if (siblings.includes('root')) continue;
      findings.push({
        id: `facet-hygiene:dup:${fr.file}:${kind}`,
        enhancement: 'facet-hygiene',
        ruleId: 'duplicate-facet-kind',
        severity: 'suggest',
        file: fr.file,
        message: `${relFile(fr.file)} 含 ${siblings.length} 个并列 \`${kind}\` 切面，疑重复筛选/列表包装`,
        evidence: { facetIds: siblings, kind },
        optimization: {
          id: 'merge-facet-wrappers',
          title: '合并重复切面包装',
          description: '保留一处根容器，内层仅渲染内容；对齐 FilterBar + Workbench 分层。',
          selectable: true,
        },
      });
    }
  }
  return findings;
}