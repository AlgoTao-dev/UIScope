import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ScanResult } from '../types.js';
import {
  getScanReportCounts,
  readScanReportSectionFromFile,
  readTextReportLinesSync,
  sliceScanReportSection,
} from '../report/read-scan-report.js';

const mini: ScanResult = {
  trees: [{ file: 'a.vue', usesLibrary: true, importSources: [], tree: { kind: 'root', name: 'a', children: [] } }],
  styleOverrides: [],
  styleChains: [],
  facetReports: [
    { file: 'a.vue', facetCount: 2, avgTemplatingRate: 0, facets: [] },
    { file: 'b.vue', facetCount: 0, avgTemplatingRate: 0, facets: [] },
  ],
  uxFindings: [
    {
      id: 'x',
      ruleId: 'core',
      severity: 'info',
      file: 'a.vue',
      message: 'm',
    },
    {
      id: 'y',
      ruleId: 'core',
      severity: 'info',
      file: 'b.vue',
      message: 'm2',
    },
    {
      id: 'z',
      ruleId: 'core',
      severity: 'info',
      file: 'c.vue',
      message: 'm3',
    },
  ],
  enhancementsRun: ['core-ux'],
  warnings: ['w1'],
  stats: {
    vueFilesScanned: 1,
    vueFilesLibraryConsumers: 1,
    reactFilesScanned: 0,
    reactFilesLibraryConsumers: 0,
    cssFilesScanned: 0,
    facetRegions: 2,
    uxFindings: 3,
  },
};

describe('read-scan-report', () => {
  it('counts sections', () => {
    const c = getScanReportCounts(mini);
    expect(c.trees).toBe(1);
    expect(c.facetReports).toBe(2);
    expect(c.uxFindings).toBe(3);
    expect(c.warnings).toBe(1);
  });

  it('slices uxFindings with offset and limit', () => {
    const slice = sliceScanReportSection(mini, 'uxFindings', { offset: 1, limit: 1 });
    expect(slice.total).toBe(3);
    expect(slice.offset).toBe(1);
    expect(slice.items).toHaveLength(1);
    expect(slice.items[0]).toMatchObject({ id: 'y' });
  });

  it('reads from json file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-read-'));
    const file = path.join(dir, 'r.json');
    fs.writeFileSync(file, JSON.stringify(mini));
    const slice = readScanReportSectionFromFile(file, 'facetReports', { limit: 1 });
    expect(slice.items).toHaveLength(1);
    expect(slice.items[0]).toMatchObject({ file: 'a.vue' });
  });

  it('reads markdown line range', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uiscope-md-'));
    const file = path.join(dir, 'r.md');
    fs.writeFileSync(file, 'L1\nL2\nL3', 'utf8');
    const slice = readTextReportLinesSync(file, { startLine: 2, endLine: 3 });
    expect(slice.totalLines).toBe(3);
    expect(slice.text).toBe('L2\nL3');
  });
});