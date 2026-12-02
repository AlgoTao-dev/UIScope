export type {
  ComponentTreeNode,
  FileComponentReport,
  UiscopeConfig,
  ScanResult,
  ScanScenarioResult,
  StyleOverrideHit,
  StyleReloadChain,
  StyleRuleRef,
  StyleUsageAnchor,
  FileFacetReport,
  FacetRegion,
  FacetScanConfig,
  UxFinding,
  UxEnhancementId,
  UxEnhancementOptionalId,
  UiscopeEnhanceConfig,
} from './types.js';
export { DEFAULT_FACET_CONFIG, analyzeFileFacets } from './scan/facet-analyze.js';
export { formatFacetReportMarkdown, formatFacetSummary } from './report/print-facets.js';
export {
  LAYOUT_CLASS_HINTS,
  uxRoleForComponent,
} from './manifest/library-ux-taxonomy.js';
export { buildUxRoleResolver, BUILTIN_WRAPPER_ROLES } from './manifest/consumer-wrapper-roles.js';
export { DEFAULT_UX_RULE_PACK, type UxRulePack, resolveUxRulePack } from './enhance/ux-rule-pack.js';
export { DEFAULT_WORKBENCH_EXPECTATIONS } from './enhance/workbench-defaults.js';
export { DEFAULT_CONFIG, loadScanConfig, mergeConfig, resolveRoots } from './config/load-config.js';
export { resolveOnlyLibraryConsumers } from './config/resolve-scan-scope.js';
export {
  DEFAULT_THRESHOLDS,
  DEFAULT_FACET_THRESHOLDS,
  DEFAULT_STYLE_THRESHOLDS,
  LIB_STYLE_STRICT,
  CONSUMER_STYLE_WITH_SKIN,
  mergeThresholds,
} from './config/defaults.js';
export { resolveThresholds } from './config/resolve-thresholds.js';
export {
  getLibraryStyleClassManifest,
  matchLibraryClassesInSelector,
  rebuildLibraryStyleClassManifest,
} from './manifest/library-style-classes.js';
export type { UiscopePreset } from './config/preset-types.js';
export type { UiscopeFramework } from './types.js';
export { resolveFrameworks, DEFAULT_FRAMEWORKS } from './config/frameworks.js';
export { applyPresets, resolvePreset } from './config/resolve-presets.js';
export { LIBRARY_STYLE_WHITELIST_CORE, whitelistByClass, whitelistClassNames } from './manifest/library-style-whitelist.js';
export { discoverLibraryComponentNames } from './manifest/library-components.js';
export { runScan, type ScanMode, type ScanOptions } from './run-scan.js';
export { ENHANCEMENT_REGISTRY, OPTIONAL_ENHANCEMENT_IDS } from './enhance/registry.js';
export { formatUxFindings, formatUxFindingsMarkdown } from './report/print-ux-findings.js';
export { formatAllTrees, formatTreeNodeLines } from './report/print-tree.js';
export { formatStyleHits } from './report/print-styles.js';
export { formatUxScanReport } from './report/format-ux-scan-report.js';
export { renderMarkdownReport } from './report/markdown-report.js';
export {
  countTextReportLines,
  getScanReportCounts,
  getScanReportCountsFromFile,
  isScanResultPayload,
  readScanReportJsonFile,
  readScanReportSectionFromFile,
  readTextReportLines,
  readTextReportLinesSync,
  sliceScanReportSection,
  type ScanReportArraySection,
  type ScanReportCounts,
  type ScanReportSlice,
  type ScanReportSliceRange,
  type TextReportLineRange,
  type TextReportSlice,
} from './report/read-scan-report.js';
export {
  createTerminalProgressReporter,
  emitScanProgress,
  type ScanPhase,
  type ScanProgressEvent,
  type ScanProgressHandler,
} from './scan/scan-progress.js';