import fs from 'node:fs';
import path from 'node:path';

const FILE_HEADER_DOC_RE = /^[\s\S]*?<template[\s>]/i;

/** 取 SFC 顶部 HTML 注释块（组件自述文档） */
export function extractSfcHeaderComment(source: string): string | undefined {
  const head = source.slice(0, Math.min(source.length, 8000));
  const match = head.match(/^\s*<!--([\s\S]*?)-->/);
  if (!match) return undefined;
  return match[1]
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

function findComponentVuePath(libraryRoot: string, componentName: string): string | undefined {
  if (!fs.existsSync(libraryRoot)) return undefined;
  let found: string | undefined;
  const walk = (dir: string) => {
    if (found) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name === `${componentName}.vue`) found = full;
    }
  };
  walk(libraryRoot);
  return found;
}

const docCache = new Map<string, string | undefined>();

export function libraryComponentDoc(
  libraryRoot: string,
  componentName: string,
): string | undefined {
  const key = `${libraryRoot}::${componentName}`;
  if (docCache.has(key)) return docCache.get(key);
  const file = findComponentVuePath(libraryRoot, componentName);
  if (!file) {
    docCache.set(key, undefined);
    return undefined;
  }
  const doc = extractSfcHeaderComment(fs.readFileSync(file, 'utf8'));
  docCache.set(key, doc);
  return doc;
}

/** 从库组件 SFC 收集模板/样式中出现的白名单候选类名 */
export function discoverClassesInVueSource(source: string): Set<string> {
  const classes = new Set<string>();
  const patterns = [
    /class=["']([^"']+)["']/g,
    /class:\s*["']([^"']+)["']/g,
    /\.([a-z][\w-]*)/gi,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(source)) !== null) {
      const chunk = m[1];
      for (const token of chunk.split(/\s+/)) {
        const norm = token.replace(/^['"]|['"]$/g, '');
        if (/^[a-z][\w-]*$/i.test(norm)) classes.add(norm);
      }
    }
  }
  return classes;
}