import type { UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { defaultActionTags, relFile, type EnhanceContext } from '../types.js';
import { walkTree } from '../tree-walk.js';

function hasPrimaryAction(tree: import('../../types.js').ComponentTreeNode, actionTags: Set<string>): boolean {
  let found = false;
  walkTree(tree, (n) => {
    if (!actionTags.has(n.name) && n.kind === 'library' && n.name !== 'Button' && n.name !== 'IconButton') return;
    if (n.kind === 'library' && (n.name === 'Button' || n.name === 'IconButton')) {
      const v = n.attrs?.variant ?? '';
      const t = n.attrs?.type ?? '';
      if (v === 'primary' || t === 'submit') found = true;
    }
    if (actionTags.has(n.name)) {
      const v = n.attrs?.variant ?? '';
      const t = n.attrs?.type ?? '';
      if (v === 'primary' || t === 'submit') found = true;
    }
  });
  return found;
}

export function runActionSemantics(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'filter-missing-primary')) return [];

  const findings: UxFinding[] = [];
  const actionTags = defaultActionTags(ctx.config);
  const treeByFile = new Map(ctx.trees.map((t) => [t.file, t.tree]));

  for (const fr of ctx.facetReports) {
    const hasFilter = fr.facets.some((f) => f.kind === 'filter-bar');
    if (!hasFilter) continue;
    const tree = treeByFile.get(fr.file);
    if (!tree) continue;
    let hasAnyAction = false;
    walkTree(tree, (n) => {
      if (actionTags.has(n.name) || n.name === 'Button' || n.name === 'IconButton') hasAnyAction = true;
    });
    if (!hasAnyAction) continue;
    if (hasPrimaryAction(tree, actionTags)) continue;

    findings.push({
      id: `action-semantics:${fr.file}`,
      enhancement: 'action-semantics',
      ruleId: 'filter-missing-primary',
      severity: 'suggest',
      file: fr.file,
      message: `${relFile(fr.file)} 筛选区有操作按钮但未见 static variant=primary 或 type=submit`,
      evidence: { actionTags: [...actionTags] },
      optimization: {
        id: 'mark-primary-query',
        title: '标主查询/提交操作',
        description: '查询或提交按钮使用 variant="primary" 或 type="submit"，与次操作 ghost 区分。',
        selectable: true,
      },
    });
  }
  return findings;
}