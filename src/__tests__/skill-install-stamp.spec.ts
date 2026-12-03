import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { isSemverGreater } from '../cli/package-version.js';
import {
  planSkillUpdates,
  readSkillInstallVersion,
  writeSkillInstallVersion,
} from '../cli/skill-install-stamp.js';
import { readPackageVersion } from '../cli/package-version.js';

describe('skill install stamp', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
    dirs.length = 0;
  });

  it('skips copy when stamp matches current package version', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-stamp-'));
    dirs.push(dir);
    writeSkillInstallVersion(dir, readPackageVersion());
    const plan = planSkillUpdates([dir], false);
    expect(plan[0]!.needsUpdate).toBe(false);
  });

  it('plans update when stamp is older', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-stamp-'));
    dirs.push(dir);
    writeSkillInstallVersion(dir, '0.0.1');
    const plan = planSkillUpdates([dir], false);
    expect(plan[0]!.needsUpdate).toBe(true);
    expect(readSkillInstallVersion(dir)).toBe('0.0.1');
  });

  it('semver greater', () => {
    expect(isSemverGreater('0.1.2', '0.1.1')).toBe(true);
    expect(isSemverGreater('0.1.1', '0.1.1')).toBe(false);
  });
});