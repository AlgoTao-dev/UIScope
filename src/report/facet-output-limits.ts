/** 终端 `formatFacetSummary` 默认展示文件数 */
export const DEFAULT_FACET_SUMMARY_FILE_LIMIT = 12;

/** Markdown 切面章节默认展示文件数 */
export const DEFAULT_FACET_MARKDOWN_FILE_LIMIT = 15;

/**
 * 解析切面文件展示上限。
 * - `0`：不截断
 * - `undefined`：使用 `defaultLimit`
 * - 正整数：该条数
 */
export function resolveFacetFileLimit(
  limit: number | undefined,
  defaultLimit: number,
): number | null {
  if (limit === 0) return null;
  if (limit == null) return defaultLimit;
  return Math.max(1, Math.floor(limit));
}

export function formatFacetTruncationGuide(options: {
  channel: 'terminal' | 'markdown';
  shown: number;
  total: number;
  /** 如「默认 12」「--facet-limit 20」 */
  limitLabel: string;
}): string[] {
  const rest = options.total - options.shown;
  if (rest <= 0) return [];

  const head =
    options.channel === 'terminal'
      ? `[uiscope:facet] 已展示 ${options.shown}/${options.total} 个含切面文件（${options.limitLabel}），另有 ${rest} 个未列出。`
      : `**切面列表截断**：已展示 **${options.shown}/${options.total}** 个文件（${options.limitLabel}），另有 **${rest}** 个未写入下文。`;

  const lines: string[] = ['', head, '', '如何全量或调整展示条数：'];

  if (options.channel === 'terminal') {
    lines.push(
      '  · 全量 JSON：uiscope facets [--root <dir>] --json > .local/uiscope-facet.json',
      '  · 终端全量：uiscope facets --facet-limit 0',
      '  · 指定条数：uiscope facets --facet-limit <n>',
      '  · Markdown 全量：uiscope facets --facet-limit 0 --out .local/uiscope-facet-report.md',
    );
  } else {
    lines.push(
      '- 全量 Markdown：`uiscope facets --facet-limit 0 --out .local/uiscope-facet-report.md`',
      '- 维护报告全量：`uiscope report --facet-limit 0 --out <path>`',
      '- 指定条数：`uiscope report --facet-limit <n> --out <path>`',
      '- 机器可读：`uiscope facets --json`',
    );
  }

  return lines;
}