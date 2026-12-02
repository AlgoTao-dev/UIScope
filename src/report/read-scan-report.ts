import fs from 'node:fs';
import readline from 'node:readline';
import type { ScanResult } from '../types.js';

export type ScanReportArraySection =
  | 'trees'
  | 'facetReports'
  | 'uxFindings'
  | 'styleOverrides'
  | 'styleChains'
  | 'warnings'
  | 'enhancementsRun';

export interface ScanReportCounts {
  trees: number;
  facetReports: number;
  facetRegions: number;
  uxFindings: number;
  styleOverrides: number;
  styleChains: number;
  warnings: number;
  enhancementsRun: number;
  stats: ScanResult['stats'] | null;
}

export interface ScanReportSliceRange {
  /** 数组区段起始下标，默认 0 */
  offset?: number;
  /** 最多返回条数；省略表示直到区段末尾 */
  limit?: number;
}

export interface ScanReportSlice<T = unknown> {
  section: ScanReportArraySection;
  total: number;
  offset: number;
  limit: number;
  items: T[];
}

export interface TextReportLineRange {
  /** 1-based inclusive */
  startLine: number;
  /** 1-based inclusive */
  endLine: number;
}

export interface TextReportSlice {
  totalLines: number;
  startLine: number;
  endLine: number;
  text: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isScanResultPayload(value: unknown): value is ScanResult {
  if (!isRecord(value)) return false;
  return (
    Array.isArray(value.trees)
    && Array.isArray(value.facetReports)
    && Array.isArray(value.uxFindings)
    && Array.isArray(value.warnings)
    && isRecord(value.stats)
  );
}

export function readScanReportJsonFile(filePath: string): ScanResult {
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (!isScanResultPayload(parsed)) {
    throw new Error(`[uiscope] 非 ScanResult JSON: ${filePath}`);
  }
  return parsed;
}

export function getScanReportCounts(report: ScanResult): ScanReportCounts {
  const facetRegions =
    report.stats?.facetRegions
    ?? report.facetReports.reduce((n, r) => n + r.facetCount, 0);
  return {
    trees: report.trees.length,
    facetReports: report.facetReports.length,
    facetRegions,
    uxFindings: report.uxFindings.length,
    styleOverrides: report.styleOverrides.length,
    styleChains: report.styleChains.length,
    warnings: report.warnings.length,
    enhancementsRun: report.enhancementsRun?.length ?? 0,
    stats: report.stats ?? null,
  };
}

export function getScanReportCountsFromFile(filePath: string): ScanReportCounts {
  return getScanReportCounts(readScanReportJsonFile(filePath));
}

function normalizeRange(
  total: number,
  range?: ScanReportSliceRange,
): { offset: number; limit: number } {
  const offset = Math.max(0, range?.offset ?? 0);
  if (offset >= total) {
    return { offset, limit: 0 };
  }
  const rest = total - offset;
  const limit =
    range?.limit == null || range.limit < 0
      ? rest
      : Math.min(rest, range.limit);
  return { offset, limit };
}

export function sliceScanReportSection<T = unknown>(
  report: ScanResult,
  section: ScanReportArraySection,
  range?: ScanReportSliceRange,
): ScanReportSlice<T> {
  const all = report[section] as T[];
  const total = all.length;
  const { offset, limit } = normalizeRange(total, range);
  const items = limit > 0 ? all.slice(offset, offset + limit) : [];
  return {
    section,
    total,
    offset,
    limit: items.length,
    items,
  };
}

export function readScanReportSectionFromFile<T = unknown>(
  filePath: string,
  section: ScanReportArraySection,
  range?: ScanReportSliceRange,
): ScanReportSlice<T> {
  const report = readScanReportJsonFile(filePath);
  return sliceScanReportSection<T>(report, section, range);
}

/** 统计 Markdown 报告行数（流式，避免整文件入内存） */
export async function countTextReportLines(filePath: string): Promise<number> {
  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  let n = 0;
  for await (const _line of rl) {
    n += 1;
  }
  return n;
}

/** 按行号读取 Markdown 报告片段（1-based，含首尾行） */
export async function readTextReportLines(
  filePath: string,
  range: TextReportLineRange,
): Promise<TextReportSlice> {
  const startLine = Math.max(1, range.startLine);
  const endLine = Math.max(startLine, range.endLine);
  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  const lines: string[] = [];
  let lineNo = 0;
  let totalLines = 0;

  for await (const line of rl) {
    lineNo += 1;
    totalLines = lineNo;
    if (lineNo >= startLine && lineNo <= endLine) {
      lines.push(line);
    }
    if (lineNo > endLine) {
      for await (const _rest of rl) {
        totalLines += 1;
      }
      break;
    }
  }

  return {
    totalLines,
    startLine,
    endLine: Math.min(endLine, startLine + lines.length - 1),
    text: lines.join('\n'),
  };
}

/** 同步按行读取（适合中等体量；大行数请用 `readTextReportLines`） */
export function readTextReportLinesSync(
  filePath: string,
  range: TextReportLineRange,
): TextReportSlice {
  const content = fs.readFileSync(filePath, 'utf8');
  const allLines = content.split(/\r?\n/);
  const totalLines = allLines.length;
  const startLine = Math.max(1, Math.min(range.startLine, totalLines));
  const endLine = Math.max(startLine, Math.min(range.endLine, totalLines));
  const text = allLines.slice(startLine - 1, endLine).join('\n');
  return { totalLines, startLine, endLine, text };
}