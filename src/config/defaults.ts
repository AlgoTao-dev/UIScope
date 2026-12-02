import type { UiscopeFacetThresholds, UiscopeStyleThresholds, UiscopeThresholds, UiscopeTreeThresholds } from '../types.js';

/** 库内组件自检：样式敏感 */
export const LIB_STYLE_STRICT: UiscopeStyleThresholds = {
  overrideRuleCount: 1,
  excludeGlobs: [],
  warnOrphanOverrides: true,
};

/** 库内默认 */
export const LIB_STYLE_DEFAULT: UiscopeStyleThresholds = {
  overrideRuleCount: 4,
  excludeGlobs: [],
  warnOrphanOverrides: true,
};

/** 消费方：约定皮肤单文件内多 variant 不计入散布重载 */
export const CONSUMER_STYLE_WITH_SKIN: UiscopeStyleThresholds = {
  overrideRuleCount: 8,
  excludeGlobs: [],
  warnOrphanOverrides: false,
};

export const DEFAULT_STYLE_THRESHOLDS: UiscopeStyleThresholds = {
  /** 单 class 规则条数；≥5 可容忍单文件多 variant 块 */
  overrideRuleCount: 5,
  excludeGlobs: [],
  warnOrphanOverrides: true,
};

export const DEFAULT_FACET_THRESHOLDS: UiscopeFacetThresholds = {
  minSubtreeNodes: 6,
  minInteractiveControls: 2,
  minFacetComponents: 4,
  minRepeatedSiblings: 3,
  classOverlapRatio: 0.5,
  templateWarnRate: 0.65,
  multiFacetWarnCount: 4,
};

export const DEFAULT_TREE_THRESHOLDS: UiscopeTreeThresholds = {
  maxLibraryNestDepth: 5,
};

export const DEFAULT_THRESHOLDS: UiscopeThresholds = {
  style: DEFAULT_STYLE_THRESHOLDS,
  facet: DEFAULT_FACET_THRESHOLDS,
  tree: DEFAULT_TREE_THRESHOLDS,
};

export function mergeThresholds(
  base: UiscopeThresholds,
  patch?: Partial<{
    style: Partial<UiscopeStyleThresholds>;
    facet: Partial<UiscopeFacetThresholds>;
    tree: Partial<UiscopeTreeThresholds>;
  }>,
): UiscopeThresholds {
  if (!patch) return base;
  return {
    style: { ...base.style, ...patch.style },
    facet: { ...base.facet, ...patch.facet },
    tree: { ...base.tree, ...patch.tree },
  };
}