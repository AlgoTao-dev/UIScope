import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIB_STYLE_DEFAULT, LIB_STYLE_STRICT } from '../config/defaults.js';
import { loadScanConfig, mergeConfig } from '../config/load-config.js';
import { applyPresets } from '../config/resolve-presets.js';
import { resolveThresholds } from '../config/resolve-thresholds.js';
import type { UiscopeConfig, ScanScenarioResult } from '../types.js';
import { findMonorepoRoot } from '../paths/monorepo-root.js';
import { resolveOnlyLibraryConsumers } from '../config/resolve-scan-scope.js';
import { runScan, type ScanOptions } from '../run-scan.js';
import { CONFIG_FILE_CANDIDATES } from '../cli/brand.js';

export interface ReportScenarioDef {
  id: string;
  label: string;
  patch: Partial<UiscopeConfig>;
  cwd: string;
}

export function buildMaintenanceScenarios(
  scanPkgDir: string,
  pkgConfig: UiscopeConfig,
  consumerCwd?: string,
): ReportScenarioDef[] {
  const scenarios: ReportScenarioDef[] = [];

  if (pkgConfig.libraryRoots.length > 0) {
    const libraryAbs = path.resolve(scanPkgDir, pkgConfig.libraryRoots[0]);
    if (fs.existsSync(libraryAbs)) {
      const libraryRel = path.relative(scanPkgDir, libraryAbs).replace(/\\/g, '/');
      const scanRoots = pkgConfig.roots.length ? pkgConfig.roots : [libraryRel];

      scenarios.push(
        {
          id: 'lib-source-all',
          label: '设计库：全部组件 SFC（样式/结构自检）',
          cwd: scanPkgDir,
          patch: {
            roots: scanRoots,
            onlyLibraryConsumers: false,
            thresholds: { style: LIB_STYLE_DEFAULT },
            libraryRoots: pkgConfig.libraryRoots,
          },
        },
        {
          id: 'lib-style-strict',
          label: '设计库：全量 SFC + 样式阈值严格',
          cwd: scanPkgDir,
          patch: {
            roots: scanRoots,
            onlyLibraryConsumers: false,
            thresholds: { style: LIB_STYLE_STRICT },
            libraryRoots: pkgConfig.libraryRoots,
          },
        },
      );
    }
  }

  const consumerConfigName = CONFIG_FILE_CANDIDATES.find((name) =>
    consumerCwd ? fs.existsSync(path.join(consumerCwd, name)) : false,
  );

  if (consumerCwd && consumerConfigName) {
    scenarios.push(
      {
        id: 'consumer-strict',
        label: '消费方：仅设计库消费文件 + 较严阈值',
        cwd: consumerCwd,
        patch: {
          onlyLibraryConsumers: true,
          thresholds: { style: { overrideRuleCount: 5 } },
        },
      },
      {
        id: 'consumer-relaxed',
        label: '消费方：仅设计库消费 + 样式阈值宽松',
        cwd: consumerCwd,
        patch: {
          onlyLibraryConsumers: true,
          thresholds: { style: { overrideRuleCount: 15, warnOrphanOverrides: false } },
        },
      },
      {
        id: 'consumer-all-vue',
        label: '消费方：全部 Vue + 默认阈值',
        cwd: consumerCwd,
        patch: { onlyLibraryConsumers: false },
      },
    );
  }

  return scenarios;
}

export async function runScenario(
  base: UiscopeConfig,
  def: ReportScenarioDef,
): Promise<ScanScenarioResult> {
  const mergedBase = await applyPresets(def.cwd, base);
  const config = mergeConfig(mergedBase, def.patch);
  const opts: ScanOptions = {
    cwd: def.cwd,
    config,
    mode: 'all',
    onlyLibraryTrees: false,
  };
  const result = await runScan(opts);
  const resolved = resolveThresholds(config);
  return {
    id: def.id,
    label: def.label,
    options: {
      roots: config.roots,
      onlyLibraryConsumers: resolveOnlyLibraryConsumers(config),
      thresholds: resolved,
      ...(config.consumerWrapperTags?.length
        ? { consumerWrapperTags: config.consumerWrapperTags.join(',') }
        : {}),
    },
    result,
  };
}

export function resolveConsumerCwd(scanPkgDir: string): string | undefined {
  const candidate = path.join(findMonorepoRoot(scanPkgDir), 'apps/web');
  return fs.existsSync(path.join(candidate, 'package.json')) ? candidate : undefined;
}

export function scanPackageDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
}

export async function loadMaintenanceScenarioDefs(scanPkgDir: string): Promise<ReportScenarioDef[]> {
  const consumerCwd = resolveConsumerCwd(scanPkgDir);
  const pkgConfig = await loadScanConfig(scanPkgDir);
  return buildMaintenanceScenarios(scanPkgDir, pkgConfig, consumerCwd);
}