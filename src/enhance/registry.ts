import type { UxEnhancementId, UxEnhancementOptionalId } from '../types.js';
import { runActionSemantics } from './rules/action-semantics.js';
import { runCoreUx } from './rules/core-ux.js';
import { runFacetHygiene } from './rules/facet-hygiene.js';
import { runFeedbackStates } from './rules/feedback-states.js';
import { runFormA11y } from './rules/form-a11y.js';
import { runHollowShell } from './rules/hollow-shell.js';
import { runI18nHints } from './rules/i18n-hints.js';
import { runListTemplating } from './rules/list-templating.js';
import { runPageRollup } from './rules/page-rollup.js';
import type { EnhanceContext, EnhancementRunner } from './types.js';

export interface EnhancementDef {
  id: UxEnhancementId;
  label: string;
  description: string;
  /** 随 facets / all / ux 默认执行 */
  builtIn: boolean;
  run: EnhancementRunner;
}

export const ENHANCEMENT_REGISTRY: EnhancementDef[] = [
  {
    id: 'core-ux',
    builtIn: true,
    label: '核心 UX 契约',
    description: '筛选条动作/输入、列表数据角色等基础完备性（固定扫描）',
    run: runCoreUx,
  },
  {
    id: 'feedback-states',
    builtIn: false,
    label: '反馈态',
    description: '列表/工作台是否具备 Empty、Spin、Skeleton（含同目录 *EmptyState）',
    run: runFeedbackStates,
  },
  {
    id: 'hollow-shell',
    builtIn: false,
    label: '空壳容器',
    description: '大子树无交互控件，疑多余包装或遗漏内容',
    run: runHollowShell,
  },
  {
    id: 'page-rollup',
    builtIn: false,
    label: '目录级工作台',
    description: '内置 Event/ExMarket/Product/Contamination 期望 + 配置 workbenchExpectations',
    run: runPageRollup,
  },
  {
    id: 'facet-hygiene',
    builtIn: false,
    label: '切面卫生',
    description: '同文件并列重复 facet kind',
    run: runFacetHygiene,
  },
  {
    id: 'form-a11y',
    builtIn: false,
    label: '表单可访问性',
    description: 'Input/FormItem 静态 label/aria/placeholder',
    run: runFormA11y,
  },
  {
    id: 'action-semantics',
    builtIn: false,
    label: '主操作语义',
    description: '筛选区是否存在 primary/submit 主操作',
    run: runActionSemantics,
  },
  {
    id: 'list-templating',
    builtIn: false,
    label: '列表模板化',
    description: 'v-for 与重复结构签名',
    run: runListTemplating,
  },
  {
    id: 'i18n-hints',
    builtIn: false,
    label: 'i18n 提示',
    description: '模板属性硬编码中文',
    run: runI18nHints,
  },
];

export const OPTIONAL_ENHANCEMENT_IDS: UxEnhancementOptionalId[] = ENHANCEMENT_REGISTRY.filter(
  (e) => !e.builtIn,
).map((e) => e.id as UxEnhancementOptionalId);

export function enhancementById(id: UxEnhancementId): EnhancementDef | undefined {
  return ENHANCEMENT_REGISTRY.find((e) => e.id === id);
}

export function runEnhancementBundle(ctx: EnhanceContext, ids: UxEnhancementId[]) {
  const findings = [];
  const seen = new Set<UxEnhancementId>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = enhancementById(id);
    if (!def) continue;
    findings.push(...def.run(ctx));
  }
  return findings;
}