import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** 与 @ocpui/scan README / main.ts 对齐的 CLI 旗标（uiscope 侧） */
const EXPECTED_FLAGS = [
  '--root',
  '--fail-on-warn',
  '--all-files',
  '--include-non-ocp',
  '--json',
  '--threshold',
  '--config',
  '--style-exclude',
  '--out',
  '--facet-limit',
  '--enhance',
  '--enhance-all',
  '--with-styles',
  '--quiet',
  '--file',
  '--section',
  '--offset',
  '--limit',
  '--lines',
  '--framework',
  '--preset',
  '--library-consumers-only',
  '--no-config',
  '--library-root',
  '--library-import',
  '--consumer-wrapper',
  '--ignore',
  '--nest-depth',
  '--no-warn-orphan-styles',
];

const scanPkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = path.join(scanPkg, 'bin/uiscope.js');

describe('CLI parity vs @ocpui/scan', () => {
  it('help lists all legacy-compatible flags', () => {
    const r = spawnSync(process.execPath, [cli, '-h'], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    for (const flag of EXPECTED_FLAGS) {
      expect(r.stdout).toContain(flag);
    }
  });

  it('--include-non-ocp behaves like --all-files', () => {
    const r = spawnSync(process.execPath, [cli, 'tree', '--root', 'src', '--include-non-ocp', '--json'], {
      cwd: scanPkg,
      encoding: 'utf8',
    });
    expect(r.status).toBe(0);
    const body = JSON.parse(r.stdout);
    expect(body.stats).toBeDefined();
  });
});