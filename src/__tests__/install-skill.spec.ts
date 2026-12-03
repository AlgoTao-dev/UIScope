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

  it('copies skill into default multi-agent project paths', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-'));
    tmpRoots.push(cwd);
    const code = await runInstallSkill(cwd, { builtin: true, dryRun: false, agents: ['cursor', 'codex'] });
    expect(code).toBe(0);
    const agentsSkillMd = path.join(cwd, '.agents/skills/uiscope-ux-optimize/SKILL.md');
    expect(fs.existsSync(agentsSkillMd)).toBe(true);
    expect(fs.readFileSync(agentsSkillMd, 'utf8')).toContain('uiscope-ux-optimize');
  });

  it('supports cursor-legacy .cursor/skills path', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-legacy-'));
    tmpRoots.push(cwd);
    const code = await runInstallSkill(cwd, { builtin: true, agents: ['cursor-legacy'] });
    expect(code).toBe(0);
    expect(fs.existsSync(path.join(cwd, '.cursor/skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
  });

  it('dry-run does not write files', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-dry-'));
    tmpRoots.push(cwd);
    const code = await runInstallSkill(cwd, { builtin: true, dryRun: true, agents: ['pi'] });
    expect(code).toBe(0);
    expect(fs.existsSync(path.join(cwd, '.agents/skills/uiscope-ux-optimize'))).toBe(false);
  });

  it('skips re-copy when skill stamp matches current version', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-install-skip-'));
    tmpRoots.push(cwd);
    expect(await runInstallSkill(cwd, { builtin: true, agents: ['pi'], checkUpdate: false })).toBe(0);
    const skillDir = path.join(cwd, '.agents/skills/uiscope-ux-optimize');
    const mtime1 = fs.statSync(path.join(skillDir, 'SKILL.md')).mtimeMs;
    expect(await runInstallSkill(cwd, { builtin: true, agents: ['pi'], checkUpdate: false })).toBe(0);
    const mtime2 = fs.statSync(path.join(skillDir, 'SKILL.md')).mtimeMs;
    expect(mtime2).toBe(mtime1);
  });

  it('skill source exists in package', () => {
    expect(fs.existsSync(path.join(pkgRoot, 'skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
  });
});