import type { ScanResult } from '../types.js';

/** 终端一行汇总：与 Markdown「汇总」、JSON `stats` 对齐，避免只看到截断的发现列表 */
export function formatScanStatsBanner(
  result: Pick<ScanResult, 'stats' | 'facetReports' | 'uxFindings' | 'warnings' | 'trees'>,
): string {
  const facetFiles = result.facetReports.filter((r) => r.facetCount > 0).length;
  const issueFiles = new Set(result.uxFindings.map((f) => f.file)).size;
  const uxWarnInWarnings = result.warnings.filter((w) => w.includes('[uiscope:ux]')).length;

  return [
    `[uiscope] 汇总 — Vue ${result.stats.vueFilesScanned}（设计库消费 ${result.stats.vueFilesLibraryConsumers}）· React ${result.stats.reactFilesScanned}（${result.stats.reactFilesLibraryConsumers}）`,
    `切面区域 ${result.stats.facetRegions}（${facetFiles} 个文件含切面）`,
    `UX 发现 ${result.stats.uxFindings}（${issueFiles} 个文件）`,
    `解析树 ${result.trees.length} 份`,
    `warnings ${result.warnings.length}（UX warn ${uxWarnInWarnings}）`,
  ].join(' · ');
}