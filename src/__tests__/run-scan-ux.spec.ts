import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadScanConfig, mergeConfig } from '../config/load-config.js';
import { runScan } from '../run-scan.js';

const scanPkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const webRoot = path.resolve(scanPkgDir, '../../../../apps/web');
const hasWeb = fs.existsSync(path.join(webRoot, 'package.json'));

describe('runScan ux integration', () => {
  it.skipIf(!hasWeb)('scans exmarket with page-rollup', async () => {
    const base = await loadScanConfig(webRoot);
    const result = await runScan({
      cwd: webRoot,
      config: mergeConfig(base, { roots: ['app/components/exmarket'] }),
      mode: 'ux',
      onlyLibraryTrees: true,
      enhance: ['page-rollup', 'feedback-states'],
    });
    expect(result.enhancementsRun).toEqual(
      expect.arrayContaining(['core-ux', 'page-rollup', 'feedback-states']),
    );
    expect(result.stats.facetRegions).toBeGreaterThan(0);
    expect(
      result.uxFindings.some(
        (f) => f.ruleId === 'filter-bar-no-input' && f.file.includes('ExMarketEmptyState'),
      ),
    ).toBe(false);
    expect(
      result.uxFindings.some(
        (f) => f.ruleId === 'list-missing-feedback' && f.file.includes('ExMarketWorkbench'),
      ),
    ).toBe(false);
    expect(result.facetReports.some((f) => f.file.includes('ExMarketFilterBar'))).toBe(true);
  });
});

describe('runScan ux minimal', () => {
  it('returns empty ux when mode tree', async () => {
    const result = await runScan({
      cwd: scanPkgDir,
      config: mergeConfig(await loadScanConfig(scanPkgDir), { roots: ['src'] }),
      mode: 'tree',
      onlyLibraryTrees: true,
    });
    expect(result.enhancementsRun).toEqual([]);
    expect(result.uxFindings).toEqual([]);
  });
});