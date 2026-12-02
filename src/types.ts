import type { LibraryStyleCategory, LibraryStyleSurface } from './manifest/library-style-whitelist.js';
import type { UxComponentRole } from './manifest/library-ux-taxonomy.js';
import type { UxRulePack } from './enhance/ux-rule-pack.js';

export interface UiscopeStyleThresholds {
  /** 同一白名单类在消费方的去重规则条数上限，超出告警 */
  overrideRuleCount: number;
  /** 不参与重载统计的样式文件 glob（相对路径片段即可） */
  excludeGlobs: string[];
  /** 无模板引用锚点却有外部重载时是否告警 */
  warnOrphanOverrides: boolean;
}

export interface UiscopeFacetThresholds {
  minSubtreeNodes: number;
  minInteractiveControls: number;
  minFacetComponents: number;
  minRepeatedSiblings: number;
  classOverlapRatio: number;
  /** 模板化率达到该值且存在信号时告警 */
  templateWarnRate: number;
  /** 单文件切面数达到该值时告警 */
  multiFacetWarnCount: number;
}

export interface UiscopeTreeThresholds {
  maxLibraryNestDepth: number;
}

export interface UiscopeThresholds {
  style: UiscopeStyleThresholds;
  facet: UiscopeFacetThresholds;
  tree: UiscopeTreeThresholds;
}

/** 内置核心 UX 规则（facets / all / ux 默认执行） */
export type UxEnhancementCoreId = 'core-ux';

/** 可选增强扫描项（CLI `--enhance` 启用） */
export type UxEnhancementOptionalId =
  | 'feedback-states'
  | 'hollow-shell'
  | 'page-rollup'
  | 'facet-hygiene'
  | 'form-a11y'
  | 'action-semantics'
  | 'list-templating'
  | 'i18n-hints';

export type UxEnhancementId = UxEnhancementCoreId | UxEnhancementOptionalId;

export interface UiscopeEnhanceConfig {
  /** 视作操作按钮的组件标签（并集 consumerWrapperTags） */
  actionTags?: string[];
  /** 视作加载/空态反馈的组件标签 */
  feedbackTags?: string[];
  /** 消费方封装组件 → UX 角色（并内置 BUILTIN_WRAPPER_ROLES） */
  wrapperRoles?: Partial<Record<string, UxComponentRole>>;
  /** 内联规则包 */
  rulePack?: Partial<UxRulePack>;
  /** 外置规则包路径（相对 cwd） */
  rulePackPath?: string;
  /** 目录级期望切面（path 片段匹配，如 `components/event`） */
  workbenchExpectations?: Array<{
    pathIncludes: string;
    requireFacetKinds: FacetKind[];
    label?: string;
  }>;
}

export type UiscopeFramework = 'vue' | 'react';

export interface UiscopeConfig {
  roots: string[];
  ignore: string[];
  /** 参与扫描的视图框架；默认 vue + react */
  frameworks?: UiscopeFramework[];
  /**
   * 组件库扩展：短 id（先 `presets/<id>/`，再外置 npm `@algotao/preset-<id>`）。
   * 具体库名不得写死在 core；由独立 preset 包提供白名单/角色/import 源。
   */
  presets?: string[];
  /** 短 id → npm 包名；用于非 `@algotao/preset-*` 命名的第三方 preset */
  presetModules?: Record<string, string>;
  libraryImportSources: string[];
  libraryRoots: string[];
  /** @deprecated 使用 thresholds.style.overrideRuleCount */
  overrideThreshold?: number;
  thresholds?: Partial<{
    style: Partial<UiscopeStyleThresholds>;
    facet: Partial<UiscopeFacetThresholds>;
    tree: Partial<UiscopeTreeThresholds>;
  }>;
  onlyLibraryConsumers?: boolean;
  consumerWrapperTags?: string[];
  enhancements?: UiscopeEnhanceConfig;
  /** 除 core-ux 外默认可选增强项 */
  defaultEnhancements?: UxEnhancementOptionalId[];
}

export type UxFindingSeverity = 'info' | 'warn' | 'suggest';

export interface UxOptimizationHint {
  id: string;
  title: string;
  description: string;
  /** 供 Agent 勾选后再改代码 */
  selectable: boolean;
}

export interface UxFinding {
  id: string;
  enhancement: UxEnhancementId;
  severity: UxFindingSeverity;
  file: string;
  facetId?: string;
  ruleId: string;
  message: string;
  evidence?: Record<string, unknown>;
  optimization?: UxOptimizationHint;
}

export interface ComponentTreeNode {
  kind: 'root' | 'library' | 'local' | 'html' | 'unknown';
  name: string;
  source?: string;
  attrs?: Record<string, string>;
  /** 库组件顶部 HTML 注释（仅 kind=library 尽力填充） */
  libraryDoc?: string;
  children: ComponentTreeNode[];
}

export interface FileTemplateHints {
  vForCount: number;
  vForOnRepeatableTags: number;
  staticChineseLiterals: Array<{ attr: string; preview: string }>;
}

export interface FileComponentReport {
  file: string;
  usesLibrary: boolean;
  importSources: string[];
  /** 本文件 SFC 顶部 HTML 注释 */
  fileDoc?: string;
  templateHints?: FileTemplateHints;
  tree: ComponentTreeNode;
}

export interface StyleOverrideHit {
  className: string;
  count: number;
  occurrences: Array<{ file: string; selector: string; line?: number }>;
}

export type StyleRuleOrigin =
  | 'consumer-vue-scoped'
  | 'consumer-vue-global'
  | 'consumer-stylesheet';

export interface StyleRuleRef {
  file: string;
  selector: string;
  line?: number;
  origin: StyleRuleOrigin;
}

export type StyleUsageKind = 'vue-template' | 'vue-style-scoped' | 'vue-style-global';

export interface StyleUsageAnchor {
  file: string;
  kind: StyleUsageKind;
  line?: number;
  className: string;
  context: string;
}

export interface StyleReloadChain {
  className: string;
  category?: LibraryStyleCategory;
  surface?: LibraryStyleSurface;
  owner?: string;
  usageAnchors: StyleUsageAnchor[];
  rules: StyleRuleRef[];
  overrideCount: number;
  /** 人类可读溯源步骤 */
  chain: string[];
}

export interface ScanScenarioResult {
  id: string;
  label: string;
  options: Record<string, unknown>;
  result: ScanResult;
}

/** 切面划分内核参数（与 UiscopeFacetThresholds 前 5 项一致） */
export type FacetScanConfig = Pick<
  UiscopeFacetThresholds,
  | 'minSubtreeNodes'
  | 'minInteractiveControls'
  | 'minFacetComponents'
  | 'minRepeatedSiblings'
  | 'classOverlapRatio'
>;

export type FacetKind =
  | 'filter-bar'
  | 'list-region'
  | 'grid-region'
  | 'form-region'
  | 'mixed-media'
  | 'action-cluster'
  | 'composite-chrome'
  | 'interactive-surface';

export interface TemplatePatternSignal {
  kind: 'repeated-sibling' | 'head-tail-mirror' | 'similar-style-cluster';
  signature: string;
  count: number;
  templatingRate: number;
  positions: number[];
  note: string;
}

export interface FacetRegion {
  id: string;
  anchorNode: string;
  kind: FacetKind;
  layoutHints: string[];
  depth: number;
  stats: {
    nodes: number;
    interactiveControls: number;
    roles: Partial<Record<string, number>>;
  };
  templatingRate: number;
  templateSignals: TemplatePatternSignal[];
  aria?: Record<string, string>;
}

export interface FileFacetReport {
  file: string;
  facetCount: number;
  avgTemplatingRate: number;
  facets: FacetRegion[];
}

export interface ScanResult {
  trees: FileComponentReport[];
  styleOverrides: StyleOverrideHit[];
  styleChains: StyleReloadChain[];
  facetReports: FileFacetReport[];
  uxFindings: UxFinding[];
  /** 本次执行的增强项（含 core-ux） */
  enhancementsRun: UxEnhancementId[];
  warnings: string[];
  stats: {
    vueFilesScanned: number;
    vueFilesLibraryConsumers: number;
    reactFilesScanned: number;
    reactFilesLibraryConsumers: number;
    cssFilesScanned: number;
    facetRegions: number;
    uxFindings: number;
  };
}

export interface MarkdownReportInput {
  generatedAt: string;
  cwd: string;
  scenarios: ScanScenarioResult[];
  /** 切面章节每场景最多展示文件数；`0` 不截断；省略则用默认 15 */
  facetFileLimit?: number;
}