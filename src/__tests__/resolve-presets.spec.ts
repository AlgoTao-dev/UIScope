import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { applyPresets, resolvePreset } from '../config/resolve-presets.js';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const monoRoot = path.resolve(pkgRoot, '../..');
const hasMonorepoOcpuiLib = fs.existsSync(path.join(monoRoot, 'packages/ocpui/core/vue'));

describe('resolvePresets', () => {
  it('loads builtin presets/ocpui by short id', async () => {
    const preset = await resolvePreset(pkgRoot, 'ocpui');
    expect(preset.id).toBe('ocpui');
    expect(preset.libraryImportSources?.length).toBeGreaterThan(0);
    expect(preset.styleWhitelist?.length).toBeGreaterThan(0);
  });

  it('loads via presetModules path override', async () => {
    const preset = await resolvePreset(pkgRoot, 'alias-ocp', {
      'alias-ocp': path.join(pkgRoot, 'presets/ocpui/index.ts'),
    });
    expect(preset.id).toBe('ocpui');
  });

  it('merges import sources from preset into config', async () => {
    const out = await applyPresets(pkgRoot, {
      roots: ['src'],
      ignore: [],
      libraryImportSources: ['@app/ui'],
      libraryRoots: [],
      presets: ['ocpui'],
    });
    expect(out.libraryImportSources).toContain('@app/ui');
    expect(out.libraryImportSources?.some((s) => s.includes('ocpui'))).toBe(true);
  });

  it.skipIf(!hasMonorepoOcpuiLib)('applies ocpui configPatch and auto libraryRoots in monorepo', async () => {
    const out = await applyPresets(monoRoot, {
      roots: ['app'],
      ignore: [],
      libraryImportSources: [],
      libraryRoots: [],
      presets: ['ocpui'],
    });
    expect(out.frameworks).toEqual(['vue']);
    expect(out.onlyLibraryConsumers).toBe(true);
    expect(out.defaultEnhancements).toContain('feedback-states');
    expect(out.libraryRoots?.length).toBeGreaterThan(0);
  });
});