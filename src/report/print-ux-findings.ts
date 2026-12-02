import type { UxFinding } from '../types.js';
import { ENHANCEMENT_REGISTRY } from '../enhance/registry.js';

export function formatUxFindings(findings: UxFinding[], limit = 20): string {
  if (!findings.length) return '[uiscope:ux] 未命中 UX 规则';
  const lines: string[] = ['[uiscope:ux] 发现项:'];
  for (const f of findings.slice(0, limit)) {
    const opt = f.optimization?.selectable ? ` → 可选优化: ${f.optimization.title}` : '';
    lines.push(`  [${f.severity}] ${f.ruleId} · ${f.message}${opt}`);
  }
  if (findings.length > limit) {
    lines.push(`  … 另有 ${findings.length - limit} 条（--json 或增大输出限制）`);
  }
  const selectable = findings.filter((f) => f.optimization?.selectable);
  if (selectable.length) {
    lines.push(
      '',
      'optimization 字段供勾选；改代码前须用户批准',
    );
  }
  return lines.join('\n');
}

export function formatUxFindingsMarkdown(findings: UxFinding[]): string {
  const lines: string[] = ['## UX 扫描发现', ''];
  if (!findings.length) {
    lines.push('_无_');
    return lines.join('\n');
  }

  const byEnhancement = new Map<string, UxFinding[]>();
  for (const f of findings) {
    const list = byEnhancement.get(f.enhancement) ?? [];
    list.push(f);
    byEnhancement.set(f.enhancement, list);
  }

  for (const [enhId, list] of byEnhancement) {
    const def = ENHANCEMENT_REGISTRY.find((e) => e.id === enhId);
    lines.push(`### ${def?.label ?? enhId}`, '');
    if (def?.description) lines.push(def.description, '');
    for (const f of list) {
      lines.push(`- **${f.severity}** \`${f.ruleId}\` — ${f.message}`);
      if (f.optimization) {
        lines.push(
          `  - 优化（可选）: **${f.optimization.title}** — ${f.optimization.description}`,
        );
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}