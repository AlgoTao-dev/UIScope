import { parse as parseSfc } from '@vue/compiler-sfc';
import { matchLibraryClassesInSelector } from '../manifest/library-style-classes.js';
import { whitelistByClass } from '../manifest/library-style-whitelist.js';
import type { UiscopeConfig, StyleReloadChain, StyleRuleRef, StyleUsageAnchor } from '../types.js';
import { isUnderLibraryRoots } from './collect-source-files.js';
import { isStylePathExcluded } from './style-path.js';
import { parseCssRules } from './style-rules.js';

function tokensInClassAttr(value: string): string[] {
  return value.split(/\s+/).map((t) => t.trim()).filter(Boolean);
}

export function findClassUsagesInVue(
  file: string,
  source: string,
  classNames: Set<string>,
): StyleUsageAnchor[] {
  const anchors: StyleUsageAnchor[] = [];
  const { descriptor } = parseSfc(source, { filename: file });
  const tpl = descriptor.template?.content ?? '';
  const lines = tpl.split('\n');

  const scanLine = (line: string, lineNo: number, kind: StyleUsageAnchor['kind']) => {
    const matches = [...line.matchAll(/class\s*=\s*["']([^"']+)["']/g),
      ...line.matchAll(/:class\s*=\s*["']([^"']+)["']/g)];
    for (const m of matches) {
      for (const token of tokensInClassAttr(m[1])) {
        if (classNames.has(token)) {
          anchors.push({ file, kind, line: lineNo + 1, className: token, context: line.trim().slice(0, 120) });
        }
      }
    }
  };

  lines.forEach((line, i) => scanLine(line, i, 'vue-template'));

  for (const style of descriptor.styles) {
    const rules = parseCssRules(file, style.content, style.loc?.start.line ?? 1);
    for (const [selector, line] of rules) {
      for (const cls of matchLibraryClassesInSelector(selector)) {
        if (classNames.has(cls)) {
          anchors.push({
            file,
            kind: style.scoped ? 'vue-style-scoped' : 'vue-style-global',
            line,
            className: cls,
            context: selector,
          });
        }
      }
    }
  }

  return anchors;
}

export function buildStyleReloadChains(
  consumerVue: Array<{ file: string; source: string }>,
  cssSources: Array<{ file: string; source: string }>,
  config: UiscopeConfig,
  classNames: Set<string>,
  styleExcludeGlobs: string[] = [],
): StyleReloadChain[] {
  const rulesByClass = new Map<string, StyleRuleRef[]>();

  const pushRule = (cls: string, rule: StyleRuleRef) => {
    const list = rulesByClass.get(cls) ?? [];
    list.push(rule);
    rulesByClass.set(cls, list);
  };

  for (const { file, source } of consumerVue) {
    if (isUnderLibraryRoots(file, config.libraryRoots)) continue;
    if (isStylePathExcluded(file, styleExcludeGlobs)) continue;
    const { descriptor } = parseSfc(source, { filename: file });
    for (const style of descriptor.styles) {
      const rules = parseCssRules(file, style.content, style.loc?.start.line ?? 1);
      for (const [selector, line] of rules) {
        for (const cls of matchLibraryClassesInSelector(selector)) {
          if (!classNames.has(cls)) continue;
          pushRule(cls, {
            file,
            selector,
            line,
            origin: style.scoped ? 'consumer-vue-scoped' : 'consumer-vue-global',
          });
        }
      }
    }
  }

  for (const { file, source } of cssSources) {
    if (isUnderLibraryRoots(file, config.libraryRoots)) continue;
    if (isStylePathExcluded(file, styleExcludeGlobs)) continue;
    const rules = parseCssRules(file, source, 1);
    for (const [selector, line] of rules) {
      for (const cls of matchLibraryClassesInSelector(selector)) {
        if (!classNames.has(cls)) continue;
        pushRule(cls, {
          file,
          selector,
          line,
          origin: 'consumer-stylesheet',
        });
      }
    }
  }

  const usagesByClass = new Map<string, StyleUsageAnchor[]>();
  for (const v of consumerVue) {
    if (isUnderLibraryRoots(v.file, config.libraryRoots)) continue;
    for (const anchor of findClassUsagesInVue(v.file, v.source, classNames)) {
      const list = usagesByClass.get(anchor.className) ?? [];
      list.push(anchor);
      usagesByClass.set(anchor.className, list);
    }
  }

  const chains: StyleReloadChain[] = [];
  const allClasses = new Set([...rulesByClass.keys(), ...usagesByClass.keys()]);

  for (const className of [...allClasses].sort()) {
    const rules = (rulesByClass.get(className) ?? []).sort((a, b) => {
      const rank = (o: StyleRuleRef['origin']) =>
        o === 'consumer-vue-scoped' ? 0 : o === 'consumer-vue-global' ? 1 : 2;
      const d = rank(a.origin) - rank(b.origin);
      if (d !== 0) return d;
      return a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0);
    });
    const usageAnchors = usagesByClass.get(className) ?? [];
    const overrideCount = rules.length;
    const meta = whitelistByClass(className);
    chains.push({
      className,
      category: meta?.category,
      surface: meta?.surface,
      owner: meta?.owner,
      usageAnchors,
      rules,
      overrideCount,
      chain: buildChainNarrative(className, usageAnchors, rules),
    });
  }

  return chains.sort((a, b) => b.overrideCount - a.overrideCount);
}

function buildChainNarrative(
  className: string,
  usages: StyleUsageAnchor[],
  rules: StyleRuleRef[],
): string[] {
  const steps: string[] = [];
  if (usages.length) {
    const byFile = [...new Set(usages.map((u) => u.file))];
    steps.push(
      `引用：${className} 出现在 ${byFile.length} 个消费方 Vue（模板/样式锚点 ${usages.length} 处）`,
    );
    for (const u of usages.slice(0, 5)) {
      steps.push(`  · ${relPath(u.file)}:${u.line ?? '?'} [${u.kind}] ${u.context}`);
    }
    if (usages.length > 5) steps.push(`  · … 另有 ${usages.length - 5} 处引用`);
  } else {
    steps.push(`引用：未发现模板/单文件样式直接书写 .${className}（仍可能被后代选择器命中）`);
  }

  if (!rules.length) {
    steps.push('重载：无消费方 CSS 规则命中');
    return steps;
  }

  steps.push(`重载链路（${rules.length} 条规则，由近及远）：`);
  for (const r of rules) {
    steps.push(`  → ${relPath(r.file)}:${r.line ?? '?'} [${r.origin}] ${r.selector.replace(/\s+/g, ' ').slice(0, 100)}`);
  }
  return steps;
}

function relPath(file: string): string {
  return file.replace(/\\/g, '/').split('/').slice(-4).join('/');
}