import type { UxFinding } from '../../types.js';
import { dirHasFeedbackCoverage } from '../dir-utils.js';
import { isRuleEnabled } from '../ux-rule-pack.js';
import { defaultFeedbackTags, relFile, type EnhanceContext } from '../types.js';
import { treeHasComponentName } from '../tree-walk.js';

export function runFeedbackStates(ctx: EnhanceContext): UxFinding[] {
  if (!isRuleEnabled(ctx.rulePack, 'list-missing-feedback')) return [];

  const findings: UxFinding[] = [];
  const feedbackTags = defaultFeedbackTags(ctx.config);

  for (const fr of ctx.facetReports) {
    const hasList = fr.facets.some((f) => f.kind === 'list-region');
    if (!hasList) continue;

    const selfTree = ctx.trees.find((t) => t.file === fr.file)?.tree;
    if (selfTree && treeHasComponentName(selfTree, feedbackTags)) continue;
    if (dirHasFeedbackCoverage(ctx.trees, fr.file, feedbackTags)) continue;

    findings.push({
      id: `feedback-states:missing:${fr.file}`,
      enhancement: 'feedback-states',
      ruleId: 'list-missing-feedback',
      severity: 'suggest',
      file: fr.file,
      message: `${relFile(fr.file)} 含列表区但本文件与同目录均未见 Empty/Spin/Skeleton 等反馈态`,
      evidence: { feedbackTags: [...feedbackTags] },
      optimization: {
        id: 'add-list-feedback',
        title: '补充加载与空态',
        description: '为列表数据态增加 Spin/SkeletonScene（加载）与 Empty/SiteEmpty（无数据）；可与 *EmptyState.vue 同目录拆分。',
        selectable: true,
      },
    });
  }

  return findings;
}