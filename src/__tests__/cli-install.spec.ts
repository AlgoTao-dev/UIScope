import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = path.join(pkgRoot, 'bin/uiscope.js');
const pkgVersion = (JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8')) as { version: string })
  .version;
const nodeMajor = Number(process.versions.node.split('.')[0]);

function runInstall(args: string[], cwd?: string) {
  return spawnSync(process.execPath, [cli, 'install', ...args], {
    cwd: cwd ?? pkgRoot,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
}

describe('cli install (skills default)', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it('install --help documents skills default and --builtin', () => {
    const r = spawnSync(process.execPath, [cli, 'install', '--help'], {
      cwd: pkgRoot,
      encoding: 'utf8',
    });
    expect(r.status).toBe(0);
    const out = r.stdout;
    expect(out).toMatch(/Modern Web Guidance/);
    expect(out).toMatch(/skills add/);
    expect(out).toMatch(/--builtin/);
  });

  it('install agents lists path table without skills', () => {
    const r = runInstall(['agents']);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/Agent id \| project skills root/);
    expect(r.stdout).toMatch(/cursor/);
  });

  it(
    'default install requires Node 22+ or delegates to skills',
    () => {
      const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-cli-inst-'));
      tmpRoots.push(cwd);
      if (nodeMajor < 22) {
        const r = runInstall(['-a', 'pi', '--no-check-update'], cwd);
        const out = `${r.stdout}\n${r.stderr}`;
        expect(r.status).toBe(0);
        expect(out).toMatch(/recommended/i);
        expect(out).toMatch(/builtin copy/);
        expect(fs.existsSync(path.join(cwd, '.agents/skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
        return;
      }
      const r = spawnSync(process.execPath, [cli, 'install', '--no-check-update'], {
        cwd,
        encoding: 'utf8',
        timeout: 8000,
        killSignal: 'SIGTERM',
      });
      const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
      expect(out).toMatch(/skills add AlgoTao-dev\/UIScope/);
    },
    15_000,
  );

  it('install -y on Node < 22 uses builtin copy', () => {
    if (nodeMajor >= 22) return;
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-cli-y-'));
    tmpRoots.push(cwd);
    const r = runInstall(['-y', '-a', 'pi', '--no-check-update'], cwd);
    expect(r.status).toBe(0);
    expect(fs.existsSync(path.join(cwd, '.agents/skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
  });

  it('install --builtin copies skill and respects stamp skip', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-cli-builtin-'));
    tmpRoots.push(cwd);
    expect(runInstall(['--builtin', '-a', 'pi', '--no-check-update'], cwd).status).toBe(0);
    const skillMd = path.join(cwd, '.agents/skills/uiscope-ux-optimize/SKILL.md');
    expect(fs.existsSync(skillMd)).toBe(true);
    const stamp = path.join(cwd, '.agents/skills/uiscope-ux-optimize/.uiscope-version');
    expect(fs.readFileSync(stamp, 'utf8').trim()).toBe(pkgVersion);

    const m1 = fs.statSync(skillMd).mtimeMs;
    const r2 = runInstall(['--builtin', '-a', 'pi', '--no-check-update'], cwd);
    expect(r2.status).toBe(0);
    expect(r2.stdout + r2.stderr).toMatch(/up to date/);
    expect(fs.statSync(skillMd).mtimeMs).toBe(m1);

    const r3 = runInstall(['--builtin', '-a', 'pi', '--force', '--no-check-update'], cwd);
    expect(r3.status).toBe(0);
    expect(r3.stdout + r3.stderr).toMatch(/installed/);
  });

  it('--force without --builtin still uses builtin copy path', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-cli-force-'));
    tmpRoots.push(cwd);
    const r = runInstall(['--force', '-a', 'pi', '--no-check-update'], cwd);
    expect(r.status).toBe(0);
    expect(r.stdout + r.stderr).toMatch(/scope=project agents=pi/);
    expect(fs.existsSync(path.join(cwd, '.agents/skills/uiscope-ux-optimize/SKILL.md'))).toBe(true);
  });
});