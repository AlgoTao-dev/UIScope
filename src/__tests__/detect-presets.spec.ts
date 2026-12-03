import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { detectPresetsFromProject, resolveAutoPresets } from '../config/detect-presets.js';

describe('detect presets', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
    dirs.length = 0;
  });

  it('detects ocpui from @ocpui/vue via preset detectPackages', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-detect-'));
    dirs.push(cwd);
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify({ dependencies: { '@ocpui/vue': '1.0.0' } }),
    );
    await expect(detectPresetsFromProject(cwd)).resolves.toEqual(['ocpui']);
  });

  it('detects preset id from @algotao/preset-* dependency', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-detect-'));
    dirs.push(cwd);
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify({ devDependencies: { '@algotao/preset-acme': '0.0.1' } }),
    );
    await expect(detectPresetsFromProject(cwd)).resolves.toEqual(['acme']);
  });

  it('skips auto when --no-auto-preset', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-detect-'));
    dirs.push(cwd);
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify({ dependencies: { '@ocpui/vue': '1.0.0' } }),
    );
    const r = await resolveAutoPresets({
      cwd,
      existingPresets: [],
      cliPresets: [],
      noAutoPreset: true,
    });
    expect(r.presets).toEqual([]);
    expect(r.autoApplied).toEqual([]);
  });

  it('respects package.json uiscope.autoPreset=false', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-detect-'));
    dirs.push(cwd);
    fs.writeFileSync(
      path.join(cwd, 'package.json'),
      JSON.stringify({
        dependencies: { '@ocpui/vue': '1.0.0' },
        uiscope: { autoPreset: false },
      }),
    );
    const r = await resolveAutoPresets({ cwd, existingPresets: [], cliPresets: [], noAutoPreset: false });
    expect(r.autoApplied).toEqual([]);
  });
});