import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';
import type { UiscopeConfig } from '../types.js';
import { CONFIG_FILE_CANDIDATES, LEGACY_CONFIG_FILE_CANDIDATES } from '../cli/brand.js';
import { normalizeLegacyScanConfig } from './normalize-legacy-config.js';
import { DEFAULT_FRAMEWORKS } from './frameworks.js';

export const DEFAULT_CONFIG: UiscopeConfig = {
  roots: ['src'],
  ignore: ['**/node_modules/**', '**/dist/**', '**/.nuxt/**', '**/.output/**'],
  frameworks: DEFAULT_FRAMEWORKS,
  presets: [],
  libraryImportSources: [],
  libraryRoots: [],
  thresholds: {},
  consumerWrapperTags: [],
};

export async function loadScanConfig(
  cwd: string,
  configFileName?: string,
): Promise<UiscopeConfig> {
  const candidates = configFileName
    ? [configFileName]
    : [...CONFIG_FILE_CANDIDATES, ...LEGACY_CONFIG_FILE_CANDIDATES];
  const jiti = createJiti(cwd, { interopDefault: true });
  for (const name of candidates) {
    const file = path.isAbsolute(name) ? name : path.join(cwd, name);
    if (!fs.existsSync(file)) continue;
    const mod = await jiti.import(file) as { default?: unknown; config?: unknown };
    const raw = mod.default ?? mod.config;
    if (raw && typeof raw === 'object') {
      const normalized = normalizeLegacyScanConfig(raw as Record<string, unknown>);
      return mergeConfig(DEFAULT_CONFIG, normalized);
    }
  }
  return { ...DEFAULT_CONFIG };
}

export function mergeConfig(base: UiscopeConfig, patch: Partial<UiscopeConfig>): UiscopeConfig {
  return {
    roots: patch.roots ?? base.roots,
    ignore: patch.ignore ?? base.ignore,
    frameworks: patch.frameworks ?? base.frameworks,
    presets: patch.presets ?? base.presets,
    presetModules: patch.presetModules ?? base.presetModules,
    libraryImportSources: patch.libraryImportSources ?? base.libraryImportSources,
    libraryRoots: patch.libraryRoots ?? base.libraryRoots,
    overrideThreshold: patch.overrideThreshold ?? base.overrideThreshold,
    thresholds: patch.thresholds
      ? {
          style: { ...base.thresholds?.style, ...patch.thresholds.style },
          facet: { ...base.thresholds?.facet, ...patch.thresholds.facet },
          tree: { ...base.thresholds?.tree, ...patch.thresholds.tree },
        }
      : base.thresholds,
    onlyLibraryConsumers: patch.onlyLibraryConsumers ?? base.onlyLibraryConsumers,
    consumerWrapperTags: patch.consumerWrapperTags ?? base.consumerWrapperTags,
    enhancements: patch.enhancements
      ? {
          ...base.enhancements,
          ...patch.enhancements,
          actionTags: patch.enhancements.actionTags ?? base.enhancements?.actionTags,
          feedbackTags: patch.enhancements.feedbackTags ?? base.enhancements?.feedbackTags,
          workbenchExpectations:
            patch.enhancements.workbenchExpectations ?? base.enhancements?.workbenchExpectations,
          wrapperRoles: patch.enhancements.wrapperRoles ?? base.enhancements?.wrapperRoles,
          rulePack: patch.enhancements.rulePack
            ? { ...base.enhancements?.rulePack, ...patch.enhancements.rulePack }
            : base.enhancements?.rulePack,
          rulePackPath: patch.enhancements.rulePackPath ?? base.enhancements?.rulePackPath,
        }
      : base.enhancements,
    defaultEnhancements: patch.defaultEnhancements ?? base.defaultEnhancements,
  };
}

export function resolveRoots(cwd: string, roots: string[]): string[] {
  return roots.map((r) => path.resolve(cwd, r));
}