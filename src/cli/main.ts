import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_CONFIG, loadScanConfig, mergeConfig } from '../config/load-config.js';
import { mergeCliIntoConfig } from './merge-cli-config.js';
import { applyPresets } from '../config/resolve-presets.js';
import { resolveOnlyLibraryConsumers } from '../config/resolve-scan-scope.js';
import type { UiscopeConfig, UiscopeFramework } from '../types.js';
import { resolveThresholds } from '../config/resolve-thresholds.js';
import { OPTIONAL_ENHANCEMENT_IDS } from '../enhance/registry.js';
import { parseEnhanceCliArgs } from '../enhance/resolve-enhancements.js';
import { renderMarkdownReport } from '../report/markdown-report.js';
import { formatAllTrees } from '../report/print-tree.js';
import { formatStyleHits } from '../report/print-styles.js';
import { formatScanStatsBanner } from '../report/format-scan-stats.js';
import { formatFacetReportMarkdown, formatFacetSummary } from '../report/print-facets.js';
import { formatUxFindings } from '../report/print-ux-findings.js';
import { formatUxScanReport } from '../report/format-ux-scan-report.js';
import {
  loadMaintenanceScenarioDefs,
  runScenario,
  scanPackageDir,
} from '../report/run-report-scenarios.js';
import {
  getScanReportCountsFromFile,
  readScanReportSectionFromFile,
  readTextReportLinesSync,
  type ScanReportArraySection,
} from '../report/read-scan-report.js';
import { createTerminalProgressReporter } from '../scan/scan-progress.js';
import { runScan, type ScanMode } from '../run-scan.js';
import {
  cliBrandName,
  cliTag,
  defaultConfigHintBasename,
  defaultMaintenanceReportBasename,
} from './brand.js';
import { resolveAutoPresets } from '../config/detect-presets.js';
import { printVersionStatus } from './check-update.js';
import { parseInstallArgs, printInstallHints, runInstallSkill } from './install-skill.js';

function printHelp() {
  const cmd = cliBrandName();
  console.log(`用法:
  ${cmd} [install|version|tree|styles|facets|ux|all|report|read] [选项]

子命令:
  install   默认转发 Vercel skills 交互安装；-a/-g/-y；--builtin 直拷（stamp/force/dry-run/agents）
  version   显示 CLI 版本；--check 对比 npm latest
  tree      组件嵌套树（roots 下 Vue；配置了 libraryImportSources 时默认收窄消费方）
  styles    样式重载 + 溯源链
  facets    UI/UX 切面 + 核心 UX 契约（core-ux）
  ux        切面 + UX 规则（默认跳过样式，单次解析）
  all       树 + 样式 + 切面 + 核心 UX 契约（默认）
  report    生成 Markdown 维护报告（多场景对比 + 白名单）
  read      读取已落盘报告：条数统计或按区段/行范围切片（见 --file）

选项:
  --root <dir>          扫描根目录（可重复）
  --fail-on-warn        有告警时退出码 1
  --all-files           扫描 roots 下全部视图文件（覆盖消费方收窄）
  --include-non-ocp     兼容 @ocpui/scan：等同 --all-files
  --library-consumers-only  仅扫描消费设计库的文件（需 libraryImportSources）
  --framework <vue|react>  参与扫描的框架（可重复；默认 vue+react）
  --preset <id|@pkg>    组件库扩展（可重复；短 id → presets/<id>/ 或外置 @algotao/preset-<id>）
  --no-auto-preset      不根据 package.json 依赖自动启用 preset（默认会检测）
  --json                JSON 输出
  --threshold <n>       样式 overrideRuleCount（等同 thresholds.style）
  --config <file>       显式加载配置文件
  --no-config           不自动发现 uiscope/ocp-scan 配置（纯 CLI；仍可与 --config 合用）
  --library-root <dir>  设计库源码根，相对 cwd（可重复）
  --library-import <p>  判定消费方的 import 前缀（可重复；通常由 --preset 提供）
  --consumer-wrapper <tag>  站点封装组件名（可重复）
  --ignore <glob>       追加 fast-glob 忽略（可重复）
  --nest-depth <n>      库组件嵌套深度告警线（thresholds.tree）
  --template-warn-rate <n>  模板化率告警线
  --multi-facet-warn <n>    单文件切面数告警线
  --no-warn-orphan-styles   关闭无模板锚点的样式重载告警
  --style-exclude <g>   排除样式 glob（可重复）
  --out <file>          报告：report 默认维护名；ux/facets 写 Markdown + 同名 .json
  --facet-limit <n>     切面列表文件数；0=全量（默认终端 12、report 内 15）
  --enhance <id>        可选增强扫描（可重复或逗号分隔；id 见下）
  --enhance-all         启用全部可选增强
  --with-styles         与 ux 联用：额外跑样式（否则跳过 CSS IO）
  --quiet, -q           扫描时不输出进度（默认 TTY 下 stderr 显示阶段与计数）
  --file <path>         read：报告路径（.json ScanResult 或 .md）
  --section <name>      read：JSON 区段 trees|facetReports|uxFindings|...
  --offset <n>          read：区段起始下标（默认 0）
  --limit <n>           read：区段最多条数
  --lines <start-end>   read：Markdown 行范围（1-based，如 1-80）
  -h, --help            帮助

可选增强 (--enhance):
  ${OPTIONAL_ENHANCEMENT_IDS.join(', ')}`);
}

function parseArgs(argv: string[]) {
  let mode: ScanMode | 'report' | 'read' | 'install' | 'version' = 'all';
  let installArgv: string[] = [];
  let versionCheckRegistry = false;
  const roots: string[] = [];
  let failOnWarn = false;
  let onlyLibraryConsumers: boolean | undefined;
  let json = false;
  let threshold: number | undefined;
  const styleExcludes: string[] = [];
  const enhanceTokens: string[] = [];
  let enhanceAll = false;
  let withStyles = false;
  let outFile: string | undefined;
  let facetLimit: number | undefined;
  let quiet = false;
  let readFile: string | undefined;
  let readSection: ScanReportArraySection | undefined;
  let readOffset: number | undefined;
  let readLimit: number | undefined;
  let readLines: string | undefined;
  let configFile: string | undefined;
  let noConfig = false;
  const libraryRoots: string[] = [];
  const libraryImports: string[] = [];
  const consumerWrappers: string[] = [];
  const ignoreGlobs: string[] = [];
  let nestDepth: number | undefined;
  let templateWarnRate: number | undefined;
  let multiFacetWarn: number | undefined;
  let noWarnOrphanStyles = false;
  const frameworks: UiscopeFramework[] = [];
  const presets: string[] = [];
  let noAutoPreset = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === 'install') {
      mode = 'install';
      installArgv = argv.slice(i + 1);
      break;
    }
    if (arg === 'version') {
      mode = 'version';
      continue;
    }
    if (
      arg === 'tree'
      || arg === 'styles'
      || arg === 'facets'
      || arg === 'ux'
      || arg === 'all'
      || arg === 'report'
      || arg === 'read'
    ) {
      mode = arg;
      continue;
    }
    if (arg === '--quiet' || arg === '-q') {
      quiet = true;
      continue;
    }
    if (arg === '--file') {
      const next = argv[++i];
      if (next) readFile = next;
      continue;
    }
    if (arg === '--section') {
      const next = argv[++i];
      if (next) readSection = next as ScanReportArraySection;
      continue;
    }
    if (arg === '--offset') {
      const next = argv[++i];
      if (next != null && next !== '') readOffset = Number(next);
      continue;
    }
    if (arg === '--limit') {
      const next = argv[++i];
      if (next != null && next !== '') readLimit = Number(next);
      continue;
    }
    if (arg === '--lines') {
      const next = argv[++i];
      if (next) readLines = next;
      continue;
    }
    if (arg === '--fail-on-warn') {
      failOnWarn = true;
      continue;
    }
    if (arg === '--all-files' || arg === '--include-non-ocp') {
      onlyLibraryConsumers = false;
      continue;
    }
    if (arg === '--framework') {
      const next = argv[++i] as UiscopeFramework | undefined;
      if (next === 'vue' || next === 'react') frameworks.push(next);
      continue;
    }
    if (arg === '--preset') {
      const next = argv[++i];
      if (next) presets.push(next);
      continue;
    }
    if (arg === '--no-auto-preset') {
      noAutoPreset = true;
      continue;
    }
    if (arg === '--library-consumers-only') {
      onlyLibraryConsumers = true;
      continue;
    }
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (arg === '--enhance-all') {
      enhanceAll = true;
      continue;
    }
    if (arg === '--with-styles') {
      withStyles = true;
      continue;
    }
    if (arg === '--root') {
      const next = argv[++i];
      if (next) roots.push(next);
      continue;
    }
    if (arg === '--threshold') {
      const next = argv[++i];
      if (next) threshold = Number(next);
      continue;
    }
    if (arg === '--style-exclude') {
      const next = argv[++i];
      if (next) styleExcludes.push(next);
      continue;
    }
    if (arg === '--config') {
      const next = argv[++i];
      if (next) configFile = next;
      continue;
    }
    if (arg === '--no-config') {
      noConfig = true;
      continue;
    }
    if (arg === '--library-root') {
      const next = argv[++i];
      if (next) libraryRoots.push(next);
      continue;
    }
    if (arg === '--library-import') {
      const next = argv[++i];
      if (next) libraryImports.push(next);
      continue;
    }
    if (arg === '--consumer-wrapper') {
      const next = argv[++i];
      if (next) consumerWrappers.push(next);
      continue;
    }
    if (arg === '--ignore') {
      const next = argv[++i];
      if (next) ignoreGlobs.push(next);
      continue;
    }
    if (arg === '--nest-depth') {
      const next = argv[++i];
      if (next != null && next !== '') nestDepth = Number(next);
      continue;
    }
    if (arg === '--template-warn-rate') {
      const next = argv[++i];
      if (next != null && next !== '') templateWarnRate = Number(next);
      continue;
    }
    if (arg === '--multi-facet-warn') {
      const next = argv[++i];
      if (next != null && next !== '') multiFacetWarn = Number(next);
      continue;
    }
    if (arg === '--no-warn-orphan-styles') {
      noWarnOrphanStyles = true;
      continue;
    }
    if (arg === '--enhance') {
      const next = argv[++i];
      if (next) enhanceTokens.push(next);
      continue;
    }
    if (arg === '--out') {
      const next = argv[++i];
      if (next) outFile = next;
      continue;
    }
    if (arg === '--facet-limit') {
      const next = argv[++i];
      if (next != null && next !== '') facetLimit = Number(next);
      continue;
    }
    if (arg === '--check') {
      versionCheckRegistry = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    }
  }

  const parsedEnhance = parseEnhanceCliArgs(enhanceTokens);
  return {
    mode,
    installOpts: mode === 'install' ? parseInstallArgs(installArgv) : undefined,
    roots,
    failOnWarn,
    onlyLibraryConsumers,
    json,
    threshold,
    styleExcludes,
    outFile,
    facetLimit,
    enhance: parsedEnhance.ids,
    enhanceAll: enhanceAll || parsedEnhance.all,
    enhanceInvalid: parsedEnhance.invalid,
    withStyles,
    quiet,
    readFile,
    readSection,
    readOffset,
    readLimit,
    readLines,
    configFile,
    noConfig,
    libraryRoots,
    libraryImports,
    consumerWrappers,
    ignoreGlobs,
    nestDepth,
    templateWarnRate,
    multiFacetWarn,
    noWarnOrphanStyles,
    frameworks,
    presets,
    noAutoPreset,
    versionCheckRegistry,
  };
}

async function resolveBaseScanConfig(
  cwd: string,
  configFile: string | undefined,
  noConfig: boolean,
): Promise<UiscopeConfig> {
  if (noConfig) {
    if (configFile) return loadScanConfig(cwd, configFile);
    return { ...DEFAULT_CONFIG };
  }
  return loadScanConfig(cwd, configFile);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cwd = process.cwd();

  if (args.mode === 'version') {
    process.exit(await printVersionStatus(args.versionCheckRegistry));
  }

  if (args.mode === 'install') {
    const helpWanted = process.argv.slice(2).some((a) => a === '-h' || a === '--help');
    if (helpWanted) {
      printInstallHints();
      process.exit(0);
    }
    process.exit(await runInstallSkill(cwd, args.installOpts ?? {}));
  }

  if (args.enhanceInvalid.length) {
    console.error(`${cliTag()} 未知增强项: ${args.enhanceInvalid.join(', ')}`);
    console.error(`可选: ${OPTIONAL_ENHANCEMENT_IDS.join(', ')} 或 --enhance-all`);
    process.exit(1);
  }

  if (args.mode === 'read') {
    if (!args.readFile) {
      console.error(`${cliTag()} read 需要 --file <path>`);
      process.exit(1);
    }
    const file = path.resolve(cwd, args.readFile);
    if (!fs.existsSync(file)) {
      console.error(`${cliTag()} 文件不存在: ${file}`);
      process.exit(1);
    }
    if (args.readLines) {
      const m = args.readLines.match(/^(\d+)-(\d+)$/);
      if (!m) {
        console.error(`${cliTag()} --lines 格式应为 start-end，如 1-120`);
        process.exit(1);
      }
      const slice = readTextReportLinesSync(file, {
        startLine: Number(m[1]),
        endLine: Number(m[2]),
      });
      if (args.json) {
        console.log(JSON.stringify(slice, null, 2));
      } else {
        console.log(
          `# lines ${slice.startLine}-${slice.endLine} / ${slice.totalLines}\n\n${slice.text}`,
        );
      }
      return;
    }
    if (args.readSection) {
      if (!/\.json$/i.test(file)) {
        console.error(`${cliTag()} --section 仅用于 ScanResult .json 侧车`);
        process.exit(1);
      }
      const slice = readScanReportSectionFromFile(file, args.readSection, {
        offset: args.readOffset,
        limit: args.readLimit,
      });
      console.log(JSON.stringify(slice, null, 2));
      return;
    }
    if (/\.md$/i.test(file)) {
      console.error(`${cliTag()} Markdown 请用 --lines <start-end>，或改用同名 .json 统计条数`);
      process.exit(1);
    }
    const counts = getScanReportCountsFromFile(file);
    console.log(JSON.stringify(counts, null, 2));
    return;
  }

  if (args.mode === 'report') {
    const scanPkgDir = scanPackageDir();
    const defs = await loadMaintenanceScenarioDefs(scanPkgDir);
    const scenarios = [];
    for (const def of defs) {
      let base = await loadScanConfig(def.cwd);
      if (args.presets.length) {
        base = mergeConfig(base, {
          presets: [...new Set([...(base.presets ?? []), ...args.presets])],
        });
      }
      scenarios.push(await runScenario(base, def));
    }
    const md = renderMarkdownReport({
      generatedAt: new Date().toISOString(),
      cwd,
      scenarios,
      facetFileLimit: args.facetLimit,
    });
    const out = path.resolve(cwd, args.outFile ?? defaultMaintenanceReportBasename());
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, md, 'utf8');
    console.log(`${cliTag()} 报告已写入 → ${out}`);
    return;
  }

  let base = await resolveBaseScanConfig(cwd, args.configFile, args.noConfig);
  const configPresets = base.presets ?? [];
  const presetPlan = await resolveAutoPresets({
    cwd,
    existingPresets: configPresets,
    cliPresets: args.presets,
    noAutoPreset: args.noAutoPreset,
  });
  if (presetPlan.autoApplied.length && !args.quiet && !args.json) {
    console.error(`${cliTag()} auto-preset: ${presetPlan.autoApplied.join(', ')}`);
  }
  if (presetPlan.presets.length) {
    base = mergeConfig(base, { presets: presetPlan.presets });
  }
  if (args.frameworks.length) {
    base = mergeConfig(base, { frameworks: args.frameworks });
  }
  base = await applyPresets(cwd, base);

  const presetIds = base.presets ?? [];
  const config = mergeCliIntoConfig(cwd, base, presetIds, {
    roots: args.roots,
    libraryRoots: args.libraryRoots,
    libraryImports: args.libraryImports,
    consumerWrappers: args.consumerWrappers,
    ignoreGlobs: args.ignoreGlobs,
    onlyLibraryConsumers: args.onlyLibraryConsumers,
    threshold: args.threshold,
    styleExcludes: args.styleExcludes,
    nestDepth: args.nestDepth,
    templateWarnRate: args.templateWarnRate,
    multiFacetWarn: args.multiFacetWarn,
    noWarnOrphanStyles: args.noWarnOrphanStyles,
  });

  const thresholds = resolveThresholds(config);
  const scanMode = args.mode as ScanMode;

  const onProgress =
    args.quiet || args.json ? undefined : createTerminalProgressReporter();

  const result = await runScan({
    cwd,
    config,
    mode: scanMode,
    onlyLibraryTrees: resolveOnlyLibraryConsumers(config),
    enhance: args.enhance.length ? args.enhance : undefined,
    enhanceAll: args.enhanceAll,
    withStyles: args.withStyles,
    onProgress,
    frameworks: args.frameworks.length ? args.frameworks : undefined,
  });

  const enhancementsRequested = args.enhanceAll
    ? 'all'
    : args.enhance.length
      ? args.enhance.join(',')
      : 'core-ux（仅内置）';

  const wroteOut = Boolean(args.outFile && (scanMode === 'ux' || scanMode === 'facets'));

  if (args.outFile && scanMode === 'ux') {
    const out = path.resolve(cwd, args.outFile);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const md = formatUxScanReport(result, {
      generatedAt: new Date().toISOString(),
      cwd,
      roots: config.roots,
      enhancementsRequested,
    });
    fs.writeFileSync(out, md, 'utf8');
    console.log(`${cliTag()} UX 报告 → ${out}`);
    const jsonSidecar = out.replace(/\.md$/i, '.json');
    fs.writeFileSync(jsonSidecar, JSON.stringify(result, null, 2), 'utf8');
    console.log(`${cliTag()} UX JSON → ${jsonSidecar}`);
    console.log(`\n${formatScanStatsBanner(result)}`);
    console.log('\n' + formatFacetSummary(result.facetReports, args.facetLimit ?? 20));
    console.log('\n' + formatUxFindings(result.uxFindings, 30));
    console.log(`\n${cliTag()} 已执行增强: ${result.enhancementsRun.join(', ')}`);
  }

  if (args.outFile && scanMode === 'facets') {
    const out = path.resolve(cwd, args.outFile);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const facetCap = args.facetLimit ?? 0;
    const md = [
      '# UIScope 切面报告',
      '',
      `- 生成时间：${new Date().toISOString()}`,
      `- 工作目录：\`${cwd}\``,
      `- 扫描根：${config.roots.map((r) => `\`${r}\``).join(', ')}`,
      '',
      formatFacetReportMarkdown('切面明细', result.facetReports, result.stats, {
        maxFiles: facetCap,
      }),
    ].join('\n\n');
    fs.writeFileSync(out, md, 'utf8');
    console.log(`${cliTag()} 切面报告 → ${out}`);
    const jsonSidecar = out.replace(/\.md$/i, '.json');
    fs.writeFileSync(jsonSidecar, JSON.stringify(result, null, 2), 'utf8');
    console.log(`${cliTag()} 切面 JSON → ${jsonSidecar}`);
    console.log(`\n${formatScanStatsBanner(result)}`);
    console.log('\n' + formatFacetSummary(result.facetReports, args.facetLimit ?? 20));
  }

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (!wroteOut) {
    if (args.mode === 'tree') {
      console.log(formatAllTrees(result.trees, false));
    } else if (args.mode === 'ux') {
      console.log(formatScanStatsBanner(result));
      console.log(formatFacetSummary(result.facetReports, args.facetLimit ?? 20));
      console.log('\n' + formatUxFindings(result.uxFindings, 40));
      if (result.enhancementsRun.length) {
        console.log(`\n${cliTag()} 已执行增强: ${result.enhancementsRun.join(', ')}`);
      }
    } else {
      if (args.mode !== 'styles' && args.mode !== 'facets') {
        console.log(formatAllTrees(result.trees, false));
      }
      if (args.mode === 'facets' || args.mode === 'all') {
        console.log(`\n${formatScanStatsBanner(result)}`);
        console.log('\n' + formatFacetSummary(result.facetReports, args.facetLimit));
        if (result.uxFindings.length) {
          console.log('\n' + formatUxFindings(result.uxFindings));
        }
      }
      if (args.mode === 'styles' || args.mode === 'all') {
        console.log('\n' + formatStyleHits(result.styleOverrides, thresholds.style.overrideRuleCount));
        const traced = result.styleChains.filter((c) => c.overrideCount > 0).slice(0, 5);
        if (traced.length) {
          console.log(`\n${cliTag()} 样式溯源链（前 5）:`);
          for (const chain of traced) {
            console.log(`\n.${chain.className}:`);
            for (const line of chain.chain) console.log(line);
          }
        }
      }
    }
    if (result.warnings.length) {
      console.log('\n' + result.warnings.join('\n'));
    }
  }

  if (args.failOnWarn && result.warnings.length) {
    process.exit(1);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});