import type { FileFacetReport, ScanResult } from '../types.js';
import {
  DEFAULT_FACET_MARKDOWN_FILE_LIMIT,
  DEFAULT_FACET_SUMMARY_FILE_LIMIT,
  formatFacetTruncationGuide,
  resolveFacetFileLimit,
} from './facet-output-limits.js';

function relPath(file: string): string {
  return file.replace(/\\/g, '/');
}

export function formatFacetMarkdownBlocks(
  facetReports: FileFacetReport[],
  options?: { maxFiles?: number; fileRel?: (file: string) => string },
): string[] {
  const fileRel = options?.fileRel ?? relPath;
  const lines: string[] = [];
  const withFacets = facetReports
    .filter((f) => f.facetCount > 0)
    .sort((a, b) => b.facetCount - a.facetCount);
  const totalWithFacets = withFacets.length;
  const cap = resolveFacetFileLimit(options?.maxFiles, DEFAULT_FACET_MARKDOWN_FILE_LIMIT);
  const facetFiles = cap == null ? withFacets : withFacets.slice(0, cap);

  if (!facetFiles.length) {
    lines.push('_未识别切面。_');
    return lines;
  }

  for (const fr of facetFiles) {
    lines.push(`### \`${fileRel(fr.file)}\` — ${fr.facetCount} 切面，均模板化 ${fr.avgTemplatingRate}`, '');
    for (const facet of fr.facets) {
      const roles = Object.entries(facet.stats.roles)
        .filter(([, n]) => n)
        .map(([k, n]) => `${k}:${n}`)
        .join(', ');
      lines.push(
        `- **${facet.kind}** \`${facet.id}\` · ${facet.anchorNode} · nodes ${facet.stats.nodes} · ctrl ${facet.stats.interactiveControls}`,
      );
      if (facet.layoutHints.length) lines.push(`  - 布局线索：${facet.layoutHints.join(', ')}`);
      if (roles) lines.push(`  - 角色分布：${roles}`);
      if (facet.aria) lines.push(`  - a11y：${JSON.stringify(facet.aria)}`);
      if (facet.templatingRate > 0) lines.push(`  - 模板化率：**${facet.templatingRate}**`);
      for (const sig of facet.templateSignals) {
        lines.push(`  - ${sig.kind}：${sig.note}`);
      }
    }
    lines.push('');
  }

  const limitLabel =
    cap == null
      ? '全量（maxFiles=0）'
      : options?.maxFiles != null
        ? `--facet-limit ${options.maxFiles}`
        : `默认 ${DEFAULT_FACET_MARKDOWN_FILE_LIMIT}`;

  lines.push(
    ...formatFacetTruncationGuide({
      channel: 'markdown',
      shown: facetFiles.length,
      total: totalWithFacets,
      limitLabel,
    }),
  );

  return lines;
}

export function formatFacetReportMarkdown(
  title: string,
  facetReports: FileFacetReport[],
  stats?: ScanResult['stats'],
  options?: { maxFiles?: number },
): string {
  const lines: string[] = [`## ${title}`, ''];
  if (stats) {
    lines.push(
      `- 扫描 Vue：**${stats.vueFilesScanned}**（消费方 **${stats.vueFilesLibraryConsumers}**）`,
      `- 切面区域合计：**${stats.facetRegions ?? 0}**（含切面文件 **${facetReports.filter((f) => f.facetCount > 0).length}**）`,
      '',
    );
  }
  lines.push(...formatFacetMarkdownBlocks(facetReports, { maxFiles: options?.maxFiles }));
  return lines.join('\n');
}

export function formatFacetSummary(reports: FileFacetReport[], limit?: number): string {
  const withFacets = reports.filter((r) => r.facetCount > 0);
  if (!withFacets.length) return '[uiscope:facet] 未识别到交互切面';

  const cap = resolveFacetFileLimit(limit, DEFAULT_FACET_SUMMARY_FILE_LIMIT);
  const slice = cap == null ? withFacets : withFacets.slice(0, cap);

  const lines: string[] = ['[uiscope:facet] 切面摘要:'];
  for (const r of slice) {
    const rel = r.file.replace(/\\/g, '/').split('/').slice(-2).join('/');
    lines.push(`\n${rel} — ${r.facetCount} 切面, 均模板化 ${r.avgTemplatingRate}`);
    for (const f of r.facets) {
      const hints = f.layoutHints.length ? ` [${f.layoutHints.join(',')}]` : '';
      const tmpl = f.templatingRate > 0 ? ` tmpl=${f.templatingRate}` : '';
      lines.push(
        `  · ${f.kind} @ ${f.anchorNode} nodes=${f.stats.nodes} ctrl=${f.stats.interactiveControls}${hints}${tmpl}`,
      );
      for (const sig of f.templateSignals.slice(0, 2)) {
        lines.push(`    - ${sig.kind}: ${sig.note}`);
      }
    }
  }

  const limitLabel =
    cap == null
      ? '全量（--facet-limit 0）'
      : limit != null
        ? `--facet-limit ${limit}`
        : `默认 ${DEFAULT_FACET_SUMMARY_FILE_LIMIT}`;

  lines.push(
    ...formatFacetTruncationGuide({
      channel: 'terminal',
      shown: slice.length,
      total: withFacets.length,
      limitLabel,
    }),
  );

  return lines.join('\n');
}