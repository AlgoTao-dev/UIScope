import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const scanPkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const webRoot = path.resolve(scanPkg, '../../apps/web');
const hasWebFixture = fs.existsSync(path.join(webRoot, 'package.json'));
const cli = path.join(scanPkg, 'bin/uiscope.js');
const integrationConfig = path.join(scanPkg, 'src/__tests__/fixtures/exmarket-integration.config.ts');
const jsonReport = path.resolve(scanPkg, '../../../../.local/uiscope-ux-exmarket-report.json');
const mdReport = path.resolve(scanPkg, '../../../../.local/uiscope-ux-exmarket-report.md');

function run(args: string[], cwd = scanPkg) {
  const argv = args.map((arg, i) => {
    if (i > 0 && args[i - 1] === '--config' && path.isAbsolute(arg)) {
      return path.relative(cwd, arg).replace(/\\/g, '/');
    }
    return arg;
  });
  return spawnSync(process.execPath, [cli, ...argv], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, FORCE_COLOR: '0' },
    maxBuffer: 20 * 1024 * 1024,
  });
}

describe('cli read + flags', () => {
  it('read without --file exits 1', () => {
    const r = run(['read']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/需要 --file/);
  });

  it('read missing file exits 1', () => {
    const r = run(['read', '--file', 'nope.json']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/不存在/);
  });

  it('read invalid ScanResult json exits 1', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-cli-read-'));
    try {
      const bad = path.join(dir, 'bad.json');
      fs.writeFileSync(bad, '{"trees":[]}');
      const r = run(['read', '--file', bad]);
      expect(r.status).toBe(1);
      expect(r.stderr).toMatch(/非 ScanResult/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('read md without --lines exits 1', () => {
    if (!fs.existsSync(mdReport)) return;
    const r = run(['read', '--file', mdReport]);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/Markdown/);
  });

  it('read bad --lines format exits 1', () => {
    if (!fs.existsSync(mdReport)) return;
    const r = run(['read', '--file', mdReport, '--lines', 'abc']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/start-end/);
  });

  it('read section on md exits 1', () => {
    if (!fs.existsSync(mdReport)) return;
    const r = run(['read', '--file', mdReport, '--section', 'uxFindings']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/仅用于/);
  });

  it('read json counts when report exists', () => {
    if (!fs.existsSync(jsonReport)) return;
    const r = run(['read', '--file', jsonReport]);
    expect(r.status).toBe(0);
    const body = JSON.parse(r.stdout);
    expect(typeof body.uxFindings).toBe('number');
    expect(body.stats).toBeTruthy();
  });

  it('read json section slice', () => {
    if (!fs.existsSync(jsonReport)) return;
    const r = run(['read', '--file', jsonReport, '--section', 'uxFindings', '--offset', '0', '--limit', '2']);
    expect(r.status).toBe(0);
    const body = JSON.parse(r.stdout);
    expect(body.section).toBe('uxFindings');
    expect(body.items.length).toBeLessThanOrEqual(2);
    expect(body.total).toBeGreaterThanOrEqual(body.items.length);
  });

  it('read md lines', () => {
    if (!fs.existsSync(mdReport)) return;
    const r = run(['read', '--file', mdReport, '--lines', '1-5']);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/lines 1-5/);
  });

  it.skipIf(!hasWebFixture)('ux scan --quiet suppresses progress on stderr', () => {
    const r = run(
      [
        'ux',
        '--root',
        'app/components/exmarket',
        '--config',
        integrationConfig,
        '-q',
        '--json',
      ],
      webRoot,
    );
    expect(r.status).toBe(0);
    expect(r.stderr).not.toMatch(/解析 Vue/);
    expect(() => JSON.parse(r.stdout)).not.toThrow();
  });

  it.skipIf(!hasWebFixture)('runScan onProgress receives done phase', async () => {
    const { runScan } = await import('../run-scan.js');
    const { loadScanConfig } = await import('../config/load-config.js');
    const { applyPresets } = await import('../config/resolve-presets.js');
    let config = await loadScanConfig(webRoot, integrationConfig);
    config = await applyPresets(webRoot, config);
    const events: string[] = [];
    await runScan({
      cwd: webRoot,
      config: { ...config, roots: ['app/components/exmarket'] },
      mode: 'ux',
      onlyLibraryTrees: true,
      enhance: ['feedback-states'],
      onProgress: (e) => events.push(e.phase),
    });
    expect(events).toContain('collect');
    expect(events).toContain('vue');
    expect(events).toContain('done');
  });
});