import type { UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';

export function runI18nHints(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'static-chinese-attr')) return [];

  const findings: UxFinding[] = [];
  for (const report of ctx.trees) {
    const literals = report.templateHints?.staticChineseLiterals ?? [];
    if (!literals.length) continue;
    findings.push({
      id: `i18n-hints:${report.file}`,
      enhancement: 'i18n-hints',
      ruleId: 'static-chinese-attr',
      severity: 'info',
      file: report.file,
      message: `${relFile(report.file)} 模板属性含硬编码中文（${literals.length} 处），建议 i18n`,
      evidence: { literals: literals.slice(0, 6) },
      optimization: {
        id: 'i18n-template-attrs',
        title: '属性文案改用 i18n',
        description: 'placeholder/label/title 等改为 :placeholder="t(\'...\')" 或计算属性。',
        selectable: true,
      },
    });
  }
  return findings;
}