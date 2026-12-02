import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { runInstallSkill } from '../cli/install-skill.js';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('install skill', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it('copies skill into project .cursor/skills', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-'));
    tmpRoots.push(cwd);
    const code = runInstallSkill(cwd, { dryRun: false });
    expect(code).toBe(0);
    const skillMd = path.join(cwd, '.cursor/skills/uiscope-ux-optimize/SKILL.md');
    expect(fs.existsSync(skillMd)).toBe(true);
    expect(fs.readFileSync(skillMd, 'utf8')).toContain('uiscope-ux-optimize');
  });

  it('dry-run does not write files', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-dry-'));
    tmpRoots.push(cwd);
    const code = runInstallSkill(cwd, { dryRun: true });
    expect(code).toBe(0);
    expect(fs.existsSync(path.join(cwd, '.cursor/skills/uiscope-ux-optimize'))).toBe(false);
  });

  it('skill source exists in package', () => {
    expect(fs.existsSync(path.join(pkgRoot, 'skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
  });
});