import type { UiscopeConfig } from '../../types.js';

export interface ReactImportBinding {
  local: string;
  fromLibrary: boolean;
  source: string;
}

const IMPORT_RE =
  /import\s+(?:type\s+)?(?:(?:\{([^}]+)\})|(\w+))\s+from\s+['"]([^'"]+)['"]/g;

function isLibrarySource(source: string, patterns: string[]): boolean {
  return patterns.some((p) => source === p || source.startsWith(p));
}

export function parseJsxImports(source: string, config: UiscopeConfig): ReactImportBinding[] {
  const bindings: ReactImportBinding[] = [];
  let match: RegExpExecArray | null;
  IMPORT_RE.lastIndex = 0;
  while ((match = IMPORT_RE.exec(source)) !== null) {
    const named = match[1];
    const defaultName = match[2];
    const from = match[3];
    const fromLibrary = isLibrarySource(from, config.libraryImportSources);
    if (defaultName) bindings.push({ local: defaultName, fromLibrary, source: from });
    if (named) {
      for (const part of named.split(',')) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const aliasMatch = trimmed.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
        if (!aliasMatch) continue;
        const local = aliasMatch[2] ?? aliasMatch[1];
        bindings.push({ local, fromLibrary, source: fromLibrary ? `lib:${aliasMatch[1]}` : from });
      }
    }
  }
  return bindings;
}