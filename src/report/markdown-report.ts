import type { MarkdownReportInput, ScanScenarioResult } from '../types.js';
import { LIBRARY_STYLE_WHITELIST_CORE } from '../manifest/library-style-whitelist.js';
import { formatTreeNodeLines } from './print-tree.js';
import { formatFacetMarkdownBlocks } from './print-facets.js';

export function renderMarkdownReport(input: MarkdownReportInput): string {
  const lines: string[] = [
    '# UIScope 扫描维护报告',
    '',
    `- 生成时间：${input.generatedAt}`,
    `- 工作目录：\`${input.cwd}\``,
    '',
    '## 1. 内置样式白名单（组件开放样式面）',
    '',
    '以下为 `@algotao/uiscope` 维护态清单：`surface=public` 可供消费方合法引用/叠写；`internal` 仅组件内部。',
    '',
    '| 类名 | 分类 | 开放面 | 承载组件 | 说明 |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (const e of LIBRARY_STYLE_WHITELIST_CORE) {
    lines.push(
      `| \`.${e.className}\` | ${e.category} | ${e.surface} | ${e.owner} | ${e.note} |`,
    );
  }

  lines.push('', '## 2. 扫描场景对比', '');
  for (const scenario of input.scenarios) {
    lines.push(`### 场景：${scenario.label} (\`${scenario.id}\`)`, '');
    lines.push('参数：', '```json', JSON.stringify(scenario.options, null, 2), '```', '');
    appendScenarioStats(lines, scenario);
  }

  lines.push('', '## 3. 分场景明细', '');
  for (const scenario of input.scenarios) {
    lines.push(`### ${scenario.id} — 样式重载与溯源链`, '');
    const topChains = scenario.result.styleChains.filter((c) => c.overrideCount > 0).slice(0, 15);
    if (!topChains.length) {
      lines.push('_无消费方重载规则命中白名单类。_', '');
      continue;
    }
    for (const chain of topChains) {
      lines.push(
        `#### \`.${chain.className}\`（${chain.owner ?? '-'} / ${chain.surface ?? '-'}) — ${chain.overrideCount} 条规则`,
        '',
      );
      for (const step of chain.chain) lines.push(step);
      lines.push('');
    }

    lines.push(`### ${scenario.id} — 组件树（设计库消费文件）`, '');
    const treeFiles = scenario.result.trees.slice(0, 20);
    for (const file of treeFiles) {
      lines.push(`#### \`${rel(file.file)}\``, '');
      if (file.fileDoc) {
        lines.push('<details><summary>文件头注释</summary>', '', '```', file.fileDoc.slice(0, 800), '```', '</details>', '');
      }
      for (const line of formatTreeNodeLines(file.tree, 0)) lines.push(line);
      lines.push('');
    }
    if (scenario.result.trees.length > 20) {
      lines.push(`_… 另有 ${scenario.result.trees.length - 20} 个文件未展开_`, '');
    }

    lines.push(`### ${scenario.id} — UI/UX 切面`, '');
    lines.push(
      '切面：用户可浏览/交互的面；含筛选条、列表区、栅格、表单、图文混排等。模板化率由同级结构签名与 class 关键词重叠推断。',
      '',
    );
    lines.push(
      ...formatFacetMarkdownBlocks(scenario.result.facetReports, {
        maxFiles: input.facetFileLimit,
        fileRel: (f) => rel(f),
      }).map((l) => (l.startsWith('### ') ? `#### ${l.slice(4)}` : l)),
    );
  }

  lines.push('', '## 4. 告警汇总', '');
  for (const scenario of input.scenarios) {
    lines.push(`### ${scenario.id}`, '');
    if (!scenario.result.warnings.length) {
      lines.push('_无告警_', '');
      continue;
    }
    for (const w of scenario.result.warnings) lines.push(`- ${w}`);
    lines.push('');
  }

  return lines.join('\n');
}

function appendScenarioStats(lines: string[], scenario: ScanScenarioResult) {
  const r = scenario.result;
  lines.push(
    `- Vue 扫描数：**${r.stats.vueFilesScanned}**（设计库消费方 **${r.stats.vueFilesLibraryConsumers}**）`,
    `- CSS 文件数：**${r.stats.cssFilesScanned}**`,
    `- 组件树条目：**${r.trees.length}**`,
    `- 样式重载类命中：**${r.styleOverrides.length}**（超阈告警 **${r.warnings.filter((w) => w.includes('样式类')).length}**）`,
    `- 溯源链：**${r.styleChains.length}**`,
    `- 切面区域：**${r.stats.facetRegions ?? 0}**（文件 **${r.facetReports.filter((f) => f.facetCount > 0).length}**）`,
    `- 告警总数：**${r.warnings.length}**`,
    '',
  );
}

function rel(file: string): string {
  return file.replace(/\\/g, '/');
}