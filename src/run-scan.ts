import fs from 'node:fs';
import path from 'node:path';
import { getLibraryStyleClassManifest } from './manifest/library-style-classes.js';
import type {
  UiscopeConfig,
  UiscopeFramework,
  ScanResult,
  UxEnhancementId,
  UxEnhancementOptionalId,
} from './types.js';
import { resolveRoots } from './config/load-config.js';
import { resolveOnlyLibraryConsumers } from './config/resolve-scan-scope.js';
import { frameworkIncludes, resolveFrameworks } from './config/frameworks.js';
import {
  collectStyleFiles,
  collectVueFiles,
  isUnderLibraryRoots,
} from './scan/collect-source-files.js';
import {
  buildReactComponentTree,
  collectReactFiles,
  reactFileUsesLibrary,
} from './adapters/react/index.js';
import { buildFileComponentTree } from './scan/component-tree.js';
import { fileUsesLibrary } from './scan/file-uses-library.js';
import {
  analyzeStyleOverrides,
  collectStyleOccurrences,
} from './scan/style-rules.js';
import { buildStyleReloadChains } from './scan/style-trace.js';
import { resolveThresholds } from './config/resolve-thresholds.js';
import { analyzeFileFacets, facetSlice } from './scan/facet-analyze.js';
import { buildUxRoleResolver } from './manifest/consumer-wrapper-roles.js';
import { resolveUxRulePack } from './enhance/ux-rule-pack.js';
import { discoverLibraryComponentNames } from './manifest/library-components.js';
import { runEnhancementBundle } from './enhance/registry.js';
import { modeSupportsEnhancements, resolveEnhancements } from './enhance/resolve-enhancements.js';
import { emitScanProgress, type ScanProgressHandler } from './scan/scan-progress.js';

export type ScanMode = 'all' | 'tree' | 'styles' | 'facets' | 'ux';

export interface ScanOptions {
  cwd: string;
  config: UiscopeConfig;
  mode: ScanMode;
  onlyLibraryTrees: boolean;
  /** 可选增强项（core-ux 由 mode 自动包含） */
  enhance?: UxEnhancementOptionalId[];
  enhanceAll?: boolean;
  /** ux 模式下是否仍跑样式（默认 false，避免重复 IO） */
  withStyles?: boolean;
  /** 扫描进度（CLI / 脚本可挂终端 reporter） */
  onProgress?: ScanProgressHandler;
  /** CLI 覆盖 config.frameworks */
  frameworks?: UiscopeFramework[];
}

export async function runScan(options: ScanOptions): Promise<ScanResult> {
  const roots = resolveRoots(options.cwd, options.config.roots);

  const libraryRoots =
    options.config.libraryRoots.length > 0
      ? options.config.libraryRoots.map((r) => path.resolve(options.cwd, r))
      : [];

  const catalogRoot = libraryRoots.length > 0 ? libraryRoots[0] : '';

  const onlyLibraryConsumers = resolveOnlyLibraryConsumers(options.config);

  const config: UiscopeConfig = {
    ...options.config,
    libraryRoots,
    onlyLibraryConsumers,
  };

  const frameworks = resolveFrameworks(config, options.frameworks);
  const scanVue = frameworkIncludes(frameworks, 'vue');
  const scanReact = frameworkIncludes(frameworks, 'react');

  const vuePaths = scanVue ? await collectVueFiles(roots, config.ignore) : [];
  const reactPaths = scanReact ? await collectReactFiles(roots, config.ignore) : [];
  const cssPaths = await collectStyleFiles(roots, config.ignore);
  emitScanProgress(options.onProgress, {
    phase: 'collect',
    current: 1,
    total: 1,
    label: `${vuePaths.length} vue, ${reactPaths.length} react, ${cssPaths.length} css`,
  });

  const thresholds = resolveThresholds(config);
  const facetCfg = facetSlice(thresholds.facet);
  const libraryNames = new Set(discoverLibraryComponentNames(catalogRoot));
  const classNames = new Set(getLibraryStyleClassManifest());
  const styleExclude = thresholds.style.excludeGlobs;

  const needTrees = options.mode !== 'styles';
  const needFacets =
    options.mode === 'facets' || options.mode === 'all' || options.mode === 'ux';
  const needStyles =
    options.mode === 'styles'
    || options.mode === 'all'
    || (options.mode === 'ux' && options.withStyles);

  const trees = [];
  const consumerSources: Array<{ file: string; source: string }> = [];
  let vueFilesLibraryConsumers = 0;
  let reactFilesLibraryConsumers = 0;

  for (let vi = 0; vi < vuePaths.length; vi++) {
    const file = vuePaths[vi];
    emitScanProgress(options.onProgress, {
      phase: 'vue',
      current: vi + 1,
      total: vuePaths.length,
      label: file,
    });
    const source = fs.readFileSync(file, 'utf8');
    const usesLibrary = fileUsesLibrary(source, config, libraryNames);
    if (usesLibrary) vueFilesLibraryConsumers++;
    if (config.onlyLibraryConsumers && !usesLibrary) continue;

    consumerSources.push({ file, source });
    if (!needTrees) continue;

    const report = buildFileComponentTree(file, source, config, libraryNames, catalogRoot);
    if (!report) continue;
    const shouldIncludeTree = !options.onlyLibraryTrees || report.usesLibrary || usesLibrary;
    if (shouldIncludeTree) trees.push(report);
  }

  for (let ri = 0; ri < reactPaths.length; ri++) {
    const file = reactPaths[ri];
    emitScanProgress(options.onProgress, {
      phase: 'vue',
      current: ri + 1,
      total: reactPaths.length,
      label: file,
    });
    const source = fs.readFileSync(file, 'utf8');
    const usesLibrary = reactFileUsesLibrary(source, config, libraryNames);
    if (usesLibrary) reactFilesLibraryConsumers++;
    if (config.onlyLibraryConsumers && !usesLibrary) continue;

    consumerSources.push({ file, source });
    if (!needTrees) continue;

    const report = buildReactComponentTree(file, source, config, libraryNames);
    const shouldIncludeTree = !options.onlyLibraryTrees || report.usesLibrary || usesLibrary;
    if (shouldIncludeTree) trees.push(report);
  }

  let styleOverrides: ScanResult['styleOverrides'] = [];
  let styleChains: ScanResult['styleChains'] = [];
  let facetReports: ScanResult['facetReports'] = [];
  let uxFindings: ScanResult['uxFindings'] = [];
  let enhancementsRun: UxEnhancementId[] = [];
  let warnings: string[] = [];

  const roleFn = buildUxRoleResolver(config);

  if (needFacets) {
    for (let fi = 0; fi < trees.length; fi++) {
      const report = trees[fi];
      emitScanProgress(options.onProgress, {
        phase: 'facets',
        current: fi + 1,
        total: trees.length,
        label: report.file,
      });
      facetReports.push(analyzeFileFacets(report.file, report.tree, facetCfg, config, roleFn));
    }
    for (const fr of facetReports) {
      for (const facet of fr.facets) {
        if (
          facet.templateSignals.length
          && facet.templatingRate >= thresholds.facet.templateWarnRate
        ) {
          warnings.push(
            `[uiscope:facet] ${relFile(fr.file)} 切面 \`${facet.id}\` (${facet.kind}) 模板化率 ${facet.templatingRate}`,
          );
        }
      }
      if (fr.facetCount >= thresholds.facet.multiFacetWarnCount) {
        warnings.push(
          `[uiscope:facet] ${relFile(fr.file)} 含 ${fr.facetCount} 个交互切面（筛选/列表/内容等可能并存）`,
        );
      }
    }

    enhancementsRun = resolveEnhancements({
      mode: options.mode,
      cliEnhance: options.enhance,
      cliEnhanceAll: options.enhanceAll,
      configDefault: options.config.defaultEnhancements,
    });

    if (enhancementsRun.length) {
      emitScanProgress(options.onProgress, {
        phase: 'ux-enhance',
        current: 0,
        total: enhancementsRun.length,
        label: enhancementsRun.join(','),
      });
      const rulePack = await resolveUxRulePack(options.cwd, config);
      uxFindings = runEnhancementBundle(
        { cwd: options.cwd, config, trees, facetReports, rulePack },
        enhancementsRun,
      );
      emitScanProgress(options.onProgress, {
        phase: 'ux-enhance',
        current: enhancementsRun.length,
        total: enhancementsRun.length,
        label: `${uxFindings.length} findings`,
      });
      for (const f of uxFindings) {
        if (f.severity === 'warn') {
          warnings.push(`[uiscope:ux] ${f.message}`);
        }
      }
    }
  }

  if (needStyles) {
    const cssSources: Array<{ file: string; source: string }> = [];
    for (let ci = 0; ci < cssPaths.length; ci++) {
      const file = cssPaths[ci];
      emitScanProgress(options.onProgress, {
        phase: 'styles',
        current: ci + 1,
        total: cssPaths.length,
        label: file,
      });
      cssSources.push({ file, source: fs.readFileSync(file, 'utf8') });
    }
    const librarySourcesOnly = config.onlyLibraryConsumers
      ? consumerSources
      : consumerSources.filter(
          (v) =>
            v.file.endsWith('.vue')
              ? fileUsesLibrary(v.source, config, libraryNames)
              : reactFileUsesLibrary(v.source, config, libraryNames),
        );

    const vueSourcesOnly = librarySourcesOnly.filter((v) => v.file.endsWith('.vue'));
    const byClass = collectStyleOccurrences(vueSourcesOnly, cssSources, config, styleExclude);
    const analysis = analyzeStyleOverrides(byClass, thresholds.style.overrideRuleCount);
    styleOverrides = analysis.hits;
    warnings = warnings.concat(analysis.warnings);

    styleChains = buildStyleReloadChains(vueSourcesOnly, cssSources, config, classNames, styleExclude);
    for (const link of styleChains) {
      if (
        thresholds.style.warnOrphanOverrides
        && link.overrideCount > thresholds.style.overrideRuleCount
        && link.usageAnchors.length === 0
      ) {
        warnings.push(
          `[uiscope] ".${link.className}" 无消费方引用锚点但有 ${link.overrideCount} 条外部重载规则`,
        );
      }
    }

    if (options.mode !== 'styles' && needTrees) {
      for (const report of trees) {
        if (!report.usesLibrary && !fileUsesLibrary(fs.readFileSync(report.file, 'utf8'), config, libraryNames)) {
          continue;
        }
        const nestedLibrary = findNestedLibraryInTree(report.tree);
        for (const item of nestedLibrary) {
          if (item.depth > thresholds.tree.maxLibraryNestDepth) {
            warnings.push(
              `[uiscope] ${report.file}: 设计库组件 "${item.name}" 嵌套深度 ${item.depth}，请检查组合是否合理`,
            );
          }
        }
      }
    }
  } else if (needTrees && options.mode === 'ux') {
    for (const report of trees) {
      const nestedLibrary = findNestedLibraryInTree(report.tree);
      for (const item of nestedLibrary) {
        if (item.depth > thresholds.tree.maxLibraryNestDepth) {
          warnings.push(
            `[uiscope] ${report.file}: 设计库组件 "${item.name}" 嵌套深度 ${item.depth}，请检查组合是否合理`,
          );
        }
      }
    }
  }

  emitScanProgress(options.onProgress, {
    phase: 'done',
    current: 1,
    total: 1,
  });

  return {
    trees,
    styleOverrides,
    styleChains,
    facetReports,
    uxFindings,
    enhancementsRun,
    warnings,
    stats: {
      vueFilesScanned: config.onlyLibraryConsumers
        ? consumerSources.filter((f) => f.file.endsWith('.vue')).length
        : vuePaths.length,
      vueFilesLibraryConsumers,
      reactFilesScanned: config.onlyLibraryConsumers
        ? consumerSources.filter((f) => /\.(tsx|jsx)$/.test(f.file)).length
        : reactPaths.length,
      reactFilesLibraryConsumers,
      cssFilesScanned: needStyles ? cssPaths.length : 0,
      facetRegions: facetReports.reduce((n, r) => n + r.facetCount, 0),
      uxFindings: uxFindings.length,
    },
  };
}

function relFile(file: string): string {
  return file.replace(/\\/g, '/').split('/').slice(-3).join('/');
}

function findNestedLibraryInTree(
  root: ScanResult['trees'][0]['tree'],
): Array<{ name: string; depth: number }> {
  const out: Array<{ name: string; depth: number }> = [];
  const walk = (node: typeof root, depth: number) => {
    if (node.kind === 'library') out.push({ name: node.name, depth });
    for (const child of node.children) walk(child, depth + 1);
  };
  walk(root, 0);
  return out;
}

export function fileIsScannable(file: string, libraryRoots: string[]): boolean {
  return !isUnderLibraryRoots(file, libraryRoots);
}

export { modeSupportsEnhancements };