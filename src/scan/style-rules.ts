import { parse as parseSfc } from '@vue/compiler-sfc';
import postcss from 'postcss';
import safeParser from 'postcss-safe-parser';
import { matchLibraryClassesInSelector } from '../manifest/library-style-classes.js';
import type { UiscopeConfig, StyleOverrideHit } from '../types.js';
import { isUnderLibraryRoots } from './collect-source-files.js';
import { isStylePathExcluded } from './style-path.js';

export interface StyleRuleOccurrence {
  file: string;
  selector: string;
  line?: number;
}

export function extractStyleBlocksFromVue(
  file: string,
  source: string,
): Array<{ content: string; lineOffset: number }> {
  const { descriptor } = parseSfc(source, { filename: file });
  const blocks: Array<{ content: string; lineOffset: number }> = [];
  for (const block of descriptor.styles) {
    const lineOffset = block.loc?.start.line ?? 1;
    blocks.push({ content: block.content, lineOffset });
  }
  return blocks;
}

export function parseCssRules(
  _file: string,
  css: string,
  lineOffset = 1,
): Array<[selector: string, line?: number]> {
  const rules: Array<[string, number | undefined]> = [];
  let root: postcss.Root;
  try {
    const processed = postcss().process(css, { parser: safeParser, from: _file });
    root = (processed.root ?? postcss.parse(css)) as postcss.Root;
  } catch {
    return rules;
  }

  root.walkRules((rule) => {
    const selector = rule.selector.trim();
    if (!matchLibraryClassesInSelector(selector).length) return;
    const line = rule.source?.start
      ? rule.source.start.line + lineOffset - 1
      : undefined;
    rules.push([selector, line]);
  });

  return rules;
}

export function collectStyleOccurrences(
  vueFiles: Array<{ file: string; source: string }>,
  cssFiles: Array<{ file: string; source: string }>,
  config: UiscopeConfig,
  styleExcludeGlobs: string[] = [],
): Map<string, StyleRuleOccurrence[]> {
  const byClass = new Map<string, StyleRuleOccurrence[]>();

  const push = (cls: string, hit: StyleRuleOccurrence) => {
    const list = byClass.get(cls) ?? [];
    list.push(hit);
    byClass.set(cls, list);
  };

  for (const { file, source } of cssFiles) {
    if (isUnderLibraryRoots(file, config.libraryRoots)) continue;
    if (isStylePathExcluded(file, styleExcludeGlobs)) continue;
    const rules = parseCssRules(file, source);
    for (const [selector, line] of rules) {
      for (const cls of matchLibraryClassesInSelector(selector)) {
        push(cls, { file, selector, line });
      }
    }
  }

  for (const { file, source } of vueFiles) {
    if (isUnderLibraryRoots(file, config.libraryRoots)) continue;
    if (isStylePathExcluded(file, styleExcludeGlobs)) continue;
    for (const block of extractStyleBlocksFromVue(file, source)) {
      const rules = parseCssRules(file, block.content, block.lineOffset);
      for (const [selector, line] of rules) {
        for (const cls of matchLibraryClassesInSelector(selector)) {
          push(cls, { file, selector, line });
        }
      }
    }
  }

  return byClass;
}

export function analyzeStyleOverrides(
  byClass: Map<string, StyleRuleOccurrence[]>,
  threshold: number,
): { hits: StyleOverrideHit[]; warnings: string[] } {
  const hits: StyleOverrideHit[] = [];
  const warnings: string[] = [];

  for (const [className, occurrences] of byClass) {
    const uniqueRules = dedupeRules(occurrences);
    const count = uniqueRules.length;
    hits.push({ className, count, occurrences: uniqueRules });
    if (count > threshold) {
      warnings.push(
        `[uiscope] 样式类 ".${className}" 在消费方被重载 ${count} 次（阈值 ${threshold}）`,
      );
    }
  }

  hits.sort((a, b) => b.count - a.count);
  return { hits, warnings };
}

function dedupeRules(items: StyleRuleOccurrence[]): StyleRuleOccurrence[] {
  const seen = new Set<string>();
  const out: StyleRuleOccurrence[] = [];
  for (const item of items) {
    const key = `${item.file}::${item.selector}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}