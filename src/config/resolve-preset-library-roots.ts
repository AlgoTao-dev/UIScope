import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { findMonorepoRoot } from '../paths/monorepo-root.js';

const OCPUI_MONOREPO_LIBRARY_PATHS = [
  'packages/ocpui/core/vue',
  'packages/core/vue',
] as const;

function toRelative(cwd: string, abs: string): string {
  const rel = path.relative(cwd, abs);
  return rel && !rel.startsWith('..') ? rel : abs;
}

function firstExistingDir(candidates: string[]): string | undefined {
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isDirectory()) return c;
  }
  return undefined;
}

/** `--preset ocpui` 且未配置 libraryRoots 时，从安装路径或 monorepo 推断库源码根 */
export function resolveAutoLibraryRoots(cwd: string, presetIds: readonly string[]): string[] {
  if (!presetIds.includes('ocpui')) return [];

  const fromPkg: string[] = [];
  try {
    const require = createRequire(path.join(cwd, 'package.json'));
    const vuePkg = require.resolve('@ocpui/vue/package.json');
    const vueDir = path.dirname(vuePkg);
    const hit = firstExistingDir([
      path.join(vueDir, '../core/vue'),
      path.join(vueDir, '../../core/vue'),
      path.join(vueDir, 'node_modules/@ocpui/core/vue'),
    ]);
    if (hit) fromPkg.push(toRelative(cwd, hit));
  } catch {
    /* 未安装 @ocpui/vue */
  }
  if (fromPkg.length) return fromPkg;

  const mono = findMonorepoRoot(cwd);
  for (const rel of OCPUI_MONOREPO_LIBRARY_PATHS) {
    const abs = path.join(mono, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
      return [toRelative(cwd, abs)];
    }
  }

  return [];
}