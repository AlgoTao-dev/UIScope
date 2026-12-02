import type { UiscopeConfig } from '../types.js';
import { mergeConfig } from '../config/load-config.js';
import { resolveAutoLibraryRoots } from '../config/resolve-preset-library-roots.js';

export interface CliScanOptions {
  roots: string[];
  libraryRoots: string[];
  libraryImports: string[];
  consumerWrappers: string[];
  ignoreGlobs: string[];
  onlyLibraryConsumers?: boolean;
  threshold?: number;
  styleExcludes: string[];
  nestDepth?: number;
  templateWarnRate?: number;
  multiFacetWarn?: number;
  noWarnOrphanStyles?: boolean;
}

export function mergeCliIntoConfig(
  cwd: string,
  base: UiscopeConfig,
  presetIds: readonly string[],
  cli: CliScanOptions,
): UiscopeConfig {
  let libraryRoots = [...(base.libraryRoots ?? [])];
  if (libraryRoots.length === 0 && cli.libraryRoots.length === 0) {
    libraryRoots = resolveAutoLibraryRoots(cwd, presetIds);
  }
  libraryRoots = [...new Set([...libraryRoots, ...cli.libraryRoots])];

  const libraryImportSources = cli.libraryImports.length
    ? [...new Set([...(base.libraryImportSources ?? []), ...cli.libraryImports])]
    : base.libraryImportSources;

  const consumerWrapperTags = cli.consumerWrappers.length
    ? [...new Set([...(base.consumerWrapperTags ?? []), ...cli.consumerWrappers])]
    : base.consumerWrapperTags;

  const ignore = cli.ignoreGlobs.length
    ? [...new Set([...(base.ignore ?? []), ...cli.ignoreGlobs])]
    : base.ignore;

  const hasThresholdCli =
    cli.styleExcludes.length > 0
    || cli.nestDepth != null
    || cli.templateWarnRate != null
    || cli.multiFacetWarn != null
    || cli.noWarnOrphanStyles;

  const thresholdPatch = hasThresholdCli
    ? {
        thresholds: {
          style: {
            ...(cli.styleExcludes.length > 0
              ? {
                  excludeGlobs: [
                    ...(base.thresholds?.style?.excludeGlobs ?? []),
                    ...cli.styleExcludes,
                  ],
                }
              : {}),
            ...(cli.noWarnOrphanStyles ? { warnOrphanOverrides: false } : {}),
          },
          tree: cli.nestDepth != null ? { maxLibraryNestDepth: cli.nestDepth } : undefined,
          facet: {
            ...(cli.templateWarnRate != null ? { templateWarnRate: cli.templateWarnRate } : {}),
            ...(cli.multiFacetWarn != null ? { multiFacetWarnCount: cli.multiFacetWarn } : {}),
          },
        },
      }
    : {};

  return mergeConfig(base, {
    roots: cli.roots.length ? cli.roots : base.roots,
    libraryRoots,
    libraryImportSources,
    consumerWrapperTags,
    ignore,
    overrideThreshold: cli.threshold,
    ...(cli.onlyLibraryConsumers !== undefined
      ? { onlyLibraryConsumers: cli.onlyLibraryConsumers }
      : {}),
    ...thresholdPatch,
  });
}