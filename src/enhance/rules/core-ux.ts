import type { UxFinding } from '../../types.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { defaultActionTags, relFile, type EnhanceContext } from '../types.js';
import { treeHasComponentName } from '../tree-walk.js';

function mk(
  ctx: EnhanceContext,
  partial: Omit<UxFinding, 'enhancement' | 'id'> & { id?: string },
): UxFinding {
  return {
    id: partial.id ?? `${partial.ruleId}:${partial.file}:${partial.facetId ?? 'file'}`,
    enhancement: 'core-ux',
    ...partial,
  };
}

export function runCoreUx(ctx: EnhanceContext): UxFinding[] {
  const findings: UxFinding[] = [];
  const actionTags = defaultActionTags(ctx.config);
  const treeByFile = new Map(ctx.trees.map((t) => [t.file, t.tree]));

  for (const fr of ctx.facetReports) {
    const tree = treeByFile.get(fr.file);
    const hasActionInFile = tree ? treeHasComponentName(tree, actionTags) : false;
    const hasInstantFilterApply = tree
      ? treeHasComponentName(
        tree,
        new Set(['FlowFilterTrack', 'FlowNavTrack', 'SiteTag', ...actionTags]),
      )
      : false;

    for (const facet of fr.facets) {
      const roles = facet.stats.roles;
      const filters = roles.filter ?? 0;
      const controls = roles['form-control'] ?? 0;
      const lists = roles.list ?? 0;

      if (facet.kind === 'filter-bar') {
        /** 仅操作、无筛选控件：常见于 Empty + 清除/重试（class 含 filter 关键词易误标 filter-bar） */
        const actionsOnly = filters === 0 && facet.stats.interactiveControls === 0 && hasActionInFile;
        if (
          isRuleEnabled(ctx.rulePack, 'filter-bar-no-input')
          && filters === 0
          && facet.stats.interactiveControls === 0
          && !actionsOnly
        ) {
          findings.push(
            mk(ctx, {
              ruleId: 'filter-bar-no-input',
              severity: 'warn',
              file: fr.file,
              facetId: facet.id,
              message: `${relFile(fr.file)} 切面 ${facet.kind} 未见筛选类控件（Input/Select 等）`,
              evidence: { roles, layoutHints: facet.layoutHints },
              optimization: {
                id: 'add-filter-controls',
                title: '补充筛选/查询控件',
                description: '在筛选条加入 Input/Select/Search 等与查询语义匹配的设计库或站点封装组件。',
                selectable: true,
              },
            }),
          );
        } else if (
          isRuleEnabled(ctx.rulePack, 'filter-bar-missing-action')
          && controls === 0
          && !hasActionInFile
          && !(filters >= 2 && hasInstantFilterApply)
        ) {
          findings.push(
            mk(ctx, {
              ruleId: 'filter-bar-missing-action',
              severity: 'warn',
              file: fr.file,
              facetId: facet.id,
              message: `${relFile(fr.file)} 筛选切面有输入但未见按钮类操作（查询/重置/应用）`,
              evidence: { filters, controls, actionTags: [...actionTags] },
              optimization: {
                id: 'add-filter-actions',
                title: '补充查询/重置按钮',
                description: '对齐 Event/Products 工作台：SiteButton 或 Button 承担查询、清除筛选等主/次操作。',
                selectable: true,
              },
            }),
          );
        }
      }

      if (
        isRuleEnabled(ctx.rulePack, 'list-region-no-data-role')
        && facet.kind === 'list-region'
        && lists === 0
        && !facet.layoutHints.includes('list')
      ) {
        findings.push(
          mk(ctx, {
            ruleId: 'list-region-no-data-role',
            severity: 'suggest',
            file: fr.file,
            facetId: facet.id,
            message: `${relFile(fr.file)} 标为列表区但无 Table/VirtualList 等 list 角色`,
            evidence: { roles },
            optimization: {
              id: 'wire-list-component',
              title: '接入列表/表格组件',
              description: '使用 Table、VirtualList 或带 list class 的容器承载数据行。',
              selectable: true,
            },
          }),
        );
      }

      if (
        isRuleEnabled(ctx.rulePack, 'form-region-missing-submit')
        && facet.kind === 'form-region'
        && controls >= 2
        && !hasActionInFile
      ) {
        findings.push(
          mk(ctx, {
            ruleId: 'form-region-missing-submit',
            severity: 'warn',
            file: fr.file,
            facetId: facet.id,
            message: `${relFile(fr.file)} 表单区有多项输入但未见提交/确认按钮`,
            evidence: { controls },
            optimization: {
              id: 'add-form-submit',
              title: '补充提交或主操作按钮',
              description: '在表单尾部或 ConfigActionBar 增加 primary 提交/保存按钮。',
              selectable: true,
            },
          }),
        );
      }
    }
  }

  return findings;
}