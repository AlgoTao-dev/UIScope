import type { ScanResult } from '../types.js';
import { ENHANCEMENT_REGISTRY } from '../enhance/registry.js';
import { formatFacetReportMarkdown } from './print-facets.js';
import { formatUxFindingsMarkdown } from './print-ux-findings.js';

export interface UxScanReportMeta {
  generatedAt: string;
  cwd: string;
  roots: string[];
  enhancementsRequested: string;
}

export function formatUxScanReport(result: ScanResult, meta: UxScanReportMeta): string {
  const lines: string[] = [
    '# UIScope UX 扫描报告',
    '',
    `- 生成时间：${meta.generatedAt}`,
    `- 工作目录：\`${meta.cwd}\``,
    `- 扫描根：${meta.roots.length ? meta.roots.map((r) => `\`${r}\``).join(', ') : '（配置默认）'}`,
    `- 增强项：${meta.enhancementsRequested}`,
    `- 已执行：${result.enhancementsRun.join(', ') || '无'}`,
    '',
    '## 汇总',
    '',
    `- Vue 文件：**${result.stats.vueFilesScanned}**（设计库消费 **${result.stats.vueFilesLibraryConsumers}**）`,
    `- 切面区域：**${result.stats.facetRegions}**`,
    `- UX 发现：**${result.stats.uxFindings}**（warn 同步于 warnings：${result.warnings.filter((w) => w.includes('[uiscope:ux]')).length}）`,
    '',
    '### 增强模块说明',
    '',
  ];

  for (const id of result.enhancementsRun) {
    const def = ENHANCEMENT_REGISTRY.find((e) => e.id === id);
    if (def) lines.push(`- **${id}**：${def.description}`);
  }
  lines.push('');

  lines.push(formatFacetReportMarkdown('切面明细（全量）', result.facetReports, result.stats, { maxFiles: 0 }));
  lines.push('');
  lines.push(formatUxFindingsMarkdown(result.uxFindings));

  if (result.warnings.length) {
    lines.push('', '## 告警（含样式/切面/UX warn）', '');
    for (const w of result.warnings) lines.push(`- ${w}`);
  }

  lines.push(
    '',
    '## 如何复现',
    '',
    '```bash',
    `cd ${meta.cwd.replace(/\\/g, '/')}`,
    `uiscope ux --enhance-all --out <path-to-this-report.md>`,
    '```',
  );

  return lines.join('\n');
}