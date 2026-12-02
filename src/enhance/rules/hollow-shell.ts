import type { UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';

const MIN_NODES = 10;

export function runHollowShell(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'large-inert-subtree')) return [];

  const findings: UxFinding[] = [];

  for (const fr of ctx.facetReports) {
    for (const facet of fr.facets) {
      if (facet.kind === 'composite-chrome') continue;
      if (facet.stats.interactiveControls > 0) continue;
      if (facet.stats.nodes < MIN_NODES) continue;
      if (facet.kind === 'list-region' && (facet.stats.roles.list ?? 0) > 0) continue;

      findings.push({
        id: `hollow-shell:${fr.file}:${facet.id}`,
        enhancement: 'hollow-shell',
        ruleId: 'large-inert-subtree',
        severity: 'info',
        file: fr.file,
        facetId: facet.id,
        message: `${relFile(fr.file)} 切面 ${facet.kind} 子树较大(${facet.stats.nodes} 节点)但无计数的交互控件`,
        evidence: { nodes: facet.stats.nodes, roles: facet.stats.roles },
        optimization: {
          id: 'flatten-or-add-affordance',
          title: '精简包装或补足交互',
          description: '删除多余 div 包裹，或在该区域加入明确可点击/可输入控件；若为纯展示应改为 display 角色组件。',
          selectable: true,
        },
      });
    }
  }

  return findings;
}