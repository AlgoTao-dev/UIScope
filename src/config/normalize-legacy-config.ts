import type { UiscopeConfig } from '../types.js';

type RawConfig = Record<string, unknown>;

/**
 * 将 @ocpui/scan 存量配置字段并入 UiscopeConfig（零迁移读入）。
 */
export function normalizeLegacyScanConfig(raw: RawConfig): Partial<UiscopeConfig> {
  const patch: Partial<UiscopeConfig> = { ...raw } as Partial<UiscopeConfig>;

  const ocpSources = raw.ocpImportSources;
  if (Array.isArray(ocpSources) && ocpSources.every((x) => typeof x === 'string')) {
    const existing = patch.libraryImportSources ?? [];
    patch.libraryImportSources = [...new Set([...existing, ...ocpSources])];
  }

  if (raw.onlyOcpConsumers !== undefined && patch.onlyLibraryConsumers === undefined) {
    patch.onlyLibraryConsumers = Boolean(raw.onlyOcpConsumers);
  }

  const thresholds = raw.thresholds;
  if (thresholds && typeof thresholds === 'object') {
    const tree = (thresholds as RawConfig).tree;
    if (tree && typeof tree === 'object') {
      const maxOcp = (tree as RawConfig).maxOcpNestDepth;
      if (typeof maxOcp === 'number') {
        patch.thresholds = {
          ...patch.thresholds,
          tree: {
            ...patch.thresholds?.tree,
            maxLibraryNestDepth: maxOcp,
          },
        };
      }
    }
  }

  delete (patch as RawConfig).ocpImportSources;
  delete (patch as RawConfig).onlyOcpConsumers;

  return patch;
}