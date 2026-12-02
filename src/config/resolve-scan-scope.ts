import type { UiscopeConfig } from '../types.js';

/**
 * 是否只扫描「消费设计库」的 Vue。
 * - 配置显式设置时优先
 * - 否则：未配置 libraryImportSources → 扫描 roots 下全部 Vue（零配置即可用）
 * - 配置了 libraryImportSources → 默认收窄为消费方（可用 --all-files 放开）
 */
export function resolveOnlyLibraryConsumers(config: UiscopeConfig): boolean {
  if (config.onlyLibraryConsumers !== undefined) return config.onlyLibraryConsumers;
  return config.libraryImportSources.length > 0;
}