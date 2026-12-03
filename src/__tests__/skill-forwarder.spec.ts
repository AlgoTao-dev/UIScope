import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { runInstallSkill } from '../cli/install-skill.js';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('skill forwarder uiscope.mjs', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it(
    'forwards to published-layout CLI after npm install',
    async () => {
    const packDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-pack-'));
    tmpRoots.push(packDir);
    const pack = spawnSync('npm', ['pack', '--pack-destination', packDir], {
      cwd: pkgRoot,
      encoding: 'utf8',
      shell: true,
    });
    expect(pack.status).toBe(0);
    const tgz = pack.stdout
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.endsWith('.tgz'))
      .pop();
    expect(tgz).toBeTruthy();

    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-fwd-'));
    tmpRoots.push(cwd);
    expect(spawnSync('npm', ['init', '-y'], { cwd, shell: true }).status).toBe(0);
    const install = spawnSync('npm', ['install', path.join(packDir, tgz!)], { cwd, shell: true });
    expect(install.status).toBe(0);

    expect(await runInstallSkill(cwd, { builtin: true, agents: ['pi'] })).toBe(0);
    const script = path.join(cwd, '.agents/skills/uiscope-ux-optimize/scripts/uiscope.mjs');
    const r = spawnSync(process.execPath, [script, '--help'], { cwd, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('uiscope [install');
    },
    120_000,
  );
});