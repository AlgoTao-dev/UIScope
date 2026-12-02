import type { ComponentTreeNode, UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { relFile, type EnhanceContext } from '../types.js';
const INPUT_TAGS = new Set(['Input', 'Textarea', 'Select', 'Search']);

function hasStaticLabelish(attrs?: Record<string, string>): boolean {
  if (!attrs) return false;
  return Boolean(attrs.label || attrs['aria-label'] || attrs.placeholder || attrs['aria-labelledby']);
}

function nodeInsideFormItem(ancestors: ComponentTreeNode[]): boolean {
  return ancestors.some((a) => a.name === 'FormItem' && hasStaticLabelish(a.attrs));
}

function walkInputs(node: ComponentTreeNode, issues: Array<{ name: string; kind: string }>) {
  const visit = (n: ComponentTreeNode, ancestors: ComponentTreeNode[]) => {
    const inFormItem = nodeInsideFormItem(ancestors);
    if (n.kind === 'library' && INPUT_TAGS.has(n.name) && !hasStaticLabelish(n.attrs) && !inFormItem) {
      issues.push({ name: n.name, kind: n.kind });
    }
    if (
      n.kind === 'html'
      && ['input', 'textarea', 'select'].includes(n.name)
      && !hasStaticLabelish(n.attrs)
      && !inFormItem
    ) {
      issues.push({ name: n.name, kind: n.kind });
    }
    if (n.name === 'FormItem' && n.kind === 'library' && !hasStaticLabelish(n.attrs)) {
      issues.push({ name: 'FormItem', kind: n.kind });
    }
    for (const child of n.children) visit(child, [...ancestors, n]);
  };
  visit(node, []);
}

export function runFormA11y(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'control-without-label')) return [];

  const findings: UxFinding[] = [];
  for (const report of ctx.trees) {
    const issues: Array<{ name: string; kind: string }> = [];
    walkInputs(report.tree, issues);
    if (!issues.length) continue;
    findings.push({
      id: `form-a11y:${report.file}`,
      enhancement: 'form-a11y',
      ruleId: 'control-without-label',
      severity: 'suggest',
      file: report.file,
      message: `${relFile(report.file)} 有 ${issues.length} 个输入/FormItem 缺少静态 label/aria/placeholder`,
      evidence: { issues: issues.slice(0, 8) },
      optimization: {
        id: 'add-labels-a11y',
        title: '补充标签或可访问名称',
        description: '为 Input/FormItem 增加 label、aria-label 或与 label 关联的 for/id。',
        selectable: true,
      },
    });
  }
  return findings;
}