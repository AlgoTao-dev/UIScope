import path from 'node:path';
import type { FileComponentReport } from '../types.js';
import { treeHasComponentName } from './tree-walk.js';

export function normalizeDir(file: string): string {
  return path.dirname(file.replace(/\\/g, '/'));
}

export function reportsInSameDir(reports: FileComponentReport[], file: string): FileComponentReport[] {
  const dir = normalizeDir(file);
  return reports.filter((r) => normalizeDir(r.file) === dir);
}

export function dirHasFeedbackCoverage(
  reports: FileComponentReport[],
  file: string,
  feedbackTags: Set<string>,
): boolean {
  const siblings = reportsInSameDir(reports, file);
  for (const r of siblings) {
    if (/Empty(State)?\.vue$/i.test(r.file)) return true;
    if (r.tree && treeHasComponentName(r.tree, feedbackTags)) return true;
  }
  return false;
}