import type { UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';

export function runListTemplating(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'list-missing-v-for')) return [];

  const findings: UxFinding[] = [];
  const hintsByFile = new Map(ctx.trees.map((t) => [t.file, t.templateHints]));

  for (const fr of ctx.facetReports) {
    const hasList = fr.facets.some((f) => f.kind === 'list-region');
    if (!hasList) continue;
    const hints = hintsByFile.get(fr.file);
    const repeated = fr.facets.some((f) =>
      f.templateSignals.some((s) => s.kind === 'repeated-sibling'),
    );
    if (repeated) continue;
    if (hints && (hints.vForCount > 0 || hints.vForOnRepeatableTags > 0)) continue;

    findings.push({
      id: `list-templating:${fr.file}`,
      enhancement: 'list-templating',
      ruleId: 'list-missing-v-for',
      severity: 'suggest',
      file: fr.file,
      message: `${relFile(fr.file)} 列表区未见 v-for 且无重复兄弟结构签名，列表模板化可能不完整`,
      evidence: { hints },
      optimization: {
        id: 'use-v-for-list',
        title: '使用 v-for 承载行项',
        description: '将重复行项改为单模板 + v-for，或抽取 *Row 组件。',
        selectable: true,
      },
    });
  }
  return findings;
}