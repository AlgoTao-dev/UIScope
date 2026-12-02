import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ScanResult } from '../types.js';
import {
  countTextReportLines,
  getScanReportCounts,
  isScanResultPayload,
  readScanReportJsonFile,
  readTextReportLines,
  readTextReportLinesSync,
  sliceScanReportSection,
} from '../report/read-scan-report.js';

const SECTIONS = [
  'trees',
  'facetReports',
  'uxFindings',
  'styleOverrides',
  'styleChains',
  'warnings',
  'enhancementsRun',
] as const;

function fixture(extra: Partial<ScanResult> = {}): ScanResult {
  return {
    trees: [],
    styleOverrides: [],
    styleChains: [],
    facetReports: [],
    uxFindings: [],
    enhancementsRun: [],
    warnings: [],
    stats: {
      vueFilesScanned: 0,
      vueFilesLibraryConsumers: 0,
      reactFilesScanned: 0,
      reactFilesLibraryConsumers: 0,
      cssFilesScanned: 0,
      facetRegions: 0,
      uxFindings: 0,
    },
    ...extra,
  };
}

describe('read-scan-report boundaries', () => {
  it('isScanResultPayload rejects invalid shapes', () => {
    expect(isScanResultPayload(null)).toBe(false);
    expect(isScanResultPayload({ trees: [] })).toBe(false);
    expect(isScanResultPayload(fixture())).toBe(true);
  });

  it('readScanReportJsonFile throws on bad json', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocp-bad-'));
    const file = path.join(dir, 'bad.json');
    fs.writeFileSync(file, '{"trees":[]}');
    expect(() => readScanReportJsonFile(file)).toThrow(/非 ScanResult/);
  });

  it('slice offset beyond total returns empty items', () => {
    const report = fixture({ uxFindings: [{ id: '1', ruleId: 'r', severity: 'info', file: 'a', message: 'm' }] });
    const slice = sliceScanReportSection(report, 'uxFindings', { offset: 99, limit: 10 });
    expect(slice.total).toBe(1);
    expect(slice.offset).toBe(99);
    expect(slice.limit).toBe(0);
    expect(slice.items).toEqual([]);
  });

  it('slice negative offset treated as 0', () => {
    const report = fixture({ warnings: ['a', 'b'] });
    const slice = sliceScanReportSection(report, 'warnings', { offset: -5, limit: 1 });
    expect(slice.offset).toBe(0);
    expect(slice.items).toEqual(['a']);
  });

  it('slice omit limit returns rest', () => {
    const report = fixture({ warnings: ['a', 'b', 'c'] });
    const slice = sliceScanReportSection(report, 'warnings', { offset: 1 });
    expect(slice.items).toEqual(['b', 'c']);
    expect(slice.limit).toBe(2);
  });

  it('slice limit 0 returns empty', () => {
    const report = fixture({ warnings: ['a'] });
    const slice = sliceScanReportSection(report, 'warnings', { offset: 0, limit: 0 });
    expect(slice.items).toEqual([]);
  });

  it('facetRegions falls back from facetReports when stats missing', () => {
    const report = fixture({
      facetReports: [
        { file: 'a', facetCount: 3, avgTemplatingRate: 0, facets: [] },
        { file: 'b', facetCount: 1, avgTemplatingRate: 0, facets: [] },
      ],
    });
    delete (report as { stats?: ScanResult['stats'] }).stats;
    expect(getScanReportCounts(report).facetRegions).toBe(4);
  });

  it.each(SECTIONS)('slices section %s on empty report', (section) => {
    const slice = sliceScanReportSection(fixture(), section);
    expect(slice.total).toBe(0);
    expect(slice.items).toEqual([]);
  });

  it('readTextReportLinesSync clamps range past EOF', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocp-lines-'));
    const file = path.join(dir, 't.md');
    fs.writeFileSync(file, 'only', 'utf8');
    const slice = readTextReportLinesSync(file, { startLine: 5, endLine: 10 });
    expect(slice.totalLines).toBe(1);
    expect(slice.text).toBe('only');
    expect(slice.startLine).toBe(1);
    expect(slice.endLine).toBe(1);
  });

  it('readTextReportLines async matches sync', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocp-async-'));
    const file = path.join(dir, 't.md');
    const body = Array.from({ length: 50 }, (_, i) => `L${i + 1}`).join('\n');
    fs.writeFileSync(file, body, 'utf8');
    const asyncSlice = await readTextReportLines(file, { startLine: 10, endLine: 15 });
    const syncSlice = readTextReportLinesSync(file, { startLine: 10, endLine: 15 });
    expect(asyncSlice.text).toBe(syncSlice.text);
    expect(await countTextReportLines(file)).toBe(50);
    expect(asyncSlice.totalLines).toBe(50);
  });

  it('readTextReportLines when start beyond file yields empty text', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocp-past-'));
    const file = path.join(dir, 't.md');
    fs.writeFileSync(file, 'a\nb', 'utf8');
    const slice = await readTextReportLines(file, { startLine: 100, endLine: 200 });
    expect(slice.totalLines).toBe(2);
    expect(slice.text).toBe('');
  });
});