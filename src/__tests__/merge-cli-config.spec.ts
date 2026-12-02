import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../config/load-config.js';
import { mergeCliIntoConfig } from '../cli/merge-cli-config.js';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('mergeCliIntoConfig', () => {
  it('merges repeatable CLI lists and thresholds', () => {
    const out = mergeCliIntoConfig(pkgRoot, { ...DEFAULT_CONFIG }, ['ocpui'], {
      roots: ['app'],
      libraryRoots: ['extra/lib'],
      libraryImports: [],
      consumerWrappers: ['SiteButton'],
      ignoreGlobs: ['**/foo.d.ts'],
      styleExcludes: ['**/skin.css'],
      threshold: 6,
      nestDepth: 6,
      templateWarnRate: 0.7,
      multiFacetWarn: 5,
      noWarnOrphanStyles: true,
    });

    expect(out.roots).toEqual(['app']);
    expect(out.consumerWrapperTags).toContain('SiteButton');
    expect(out.ignore).toContain('**/foo.d.ts');
    expect(out.overrideThreshold).toBe(6);
    expect(out.thresholds?.tree?.maxLibraryNestDepth).toBe(6);
    expect(out.thresholds?.facet?.templateWarnRate).toBe(0.7);
    expect(out.thresholds?.facet?.multiFacetWarnCount).toBe(5);
    expect(out.thresholds?.style?.warnOrphanOverrides).toBe(false);
    expect(out.thresholds?.style?.excludeGlobs).toContain('**/skin.css');
    expect(out.libraryRoots).toContain('extra/lib');
  });

  it('auto-infers libraryRoots for ocpui preset in monorepo', () => {
    const monoRoot = path.resolve(pkgRoot, '../..');
    const ocpuiVueRoot = path.join(monoRoot, 'packages/ocpui/core/vue');
    if (!fs.existsSync(ocpuiVueRoot)) return;

    const out = mergeCliIntoConfig(monoRoot, { ...DEFAULT_CONFIG, presets: ['ocpui'] }, ['ocpui'], {
      roots: ['src'],
      libraryRoots: [],
      libraryImports: [],
      consumerWrappers: [],
      ignoreGlobs: [],
      styleExcludes: [],
    });
    const expected = path.relative(monoRoot, path.join(monoRoot, 'packages/ocpui/core/vue'));
    if (expected && !expected.startsWith('..')) {
      expect(out.libraryRoots).toContain(expected);
    }
  });
});