/**
 * 扫描用类名匹配表：与 library-style-whitelist 同步（public + internal）
 */
import { getActiveStyleWhitelist } from './library-style-whitelist.js';

let LIBRARY_STYLE_CLASS_MANIFEST: string[] = [];

export function rebuildLibraryStyleClassManifest(): void {
  LIBRARY_STYLE_CLASS_MANIFEST = getActiveStyleWhitelist().map((e) => e.className);
}

rebuildLibraryStyleClassManifest();

export function getLibraryStyleClassManifest(): readonly string[] {
  return LIBRARY_STYLE_CLASS_MANIFEST;
}

const manifestSet = () => new Set(LIBRARY_STYLE_CLASS_MANIFEST);

export function isLibraryStyleClass(token: string): boolean {
  return manifestSet().has(token);
}

export function matchLibraryClassesInSelector(selector: string): string[] {
  const found = new Set<string>();
  for (const cls of LIBRARY_STYLE_CLASS_MANIFEST) {
    const re = new RegExp(`\\.${cls}(?![\\w-])`);
    if (re.test(selector)) found.add(cls);
  }
  return [...found];
}