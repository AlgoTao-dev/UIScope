import type { UiscopeConfig } from '../types.js';

export interface ImportBinding {
  local: string;
  fromLibrary: boolean;
  source: string;
}

const IMPORT_RE =
  /import\s+(?:type\s+)?(?:(\*\s+as\s+(\w+))|(?:\{([^}]+)\})|(\w+))\s+from\s+['"]([^'"]+)['"]/g;

function isLibrarySource(source: string, patterns: string[]): boolean {
  return patterns.some((p) => source === p || source.startsWith(p));
}

export function parseScriptImports(script: string, config: UiscopeConfig): ImportBinding[] {
  const bindings: ImportBinding[] = [];
  let match: RegExpExecArray | null;
  IMPORT_RE.lastIndex = 0;
  while ((match = IMPORT_RE.exec(script)) !== null) {
    const namespace = match[2];
    const named = match[3];
    const defaultName = match[4];
    const source = match[5];
    const fromLibrary = isLibrarySource(source, config.libraryImportSources);
    if (namespace) {
      bindings.push({ local: namespace, fromLibrary, source });
    }
    if (defaultName) {
      bindings.push({ local: defaultName, fromLibrary, source });
    }
    if (named) {
      for (const part of named.split(',')) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const aliasMatch = trimmed.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
        if (!aliasMatch) continue;
        const exported = aliasMatch[1];
        const local = aliasMatch[2] ?? exported;
        bindings.push({ local, fromLibrary, source: fromLibrary ? `lib:${exported}` : source });
      }
    }
  }
  return bindings;
}

export function buildTagResolver(
  bindings: ImportBinding[],
  libraryComponentNames: Set<string>,
): (tag: string) => { kind: 'library' | 'local' | 'html' | 'unknown'; name: string; source?: string } {
  const localToBinding = new Map(bindings.map((b) => [b.local, b]));
  const libraryLower = new Map([...libraryComponentNames].map((n) => [n.toLowerCase(), n]));

  return (rawTag: string) => {
    const tag = rawTag;
    if (tag.includes('.')) {
      const [base] = tag.split('.');
      return resolve(base);
    }
    return resolve(tag);
  };

  function resolve(tag: string) {
    const pascal =
      tag.includes('-')
        ? tag
            .split('-')
            .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
            .join('')
        : tag;

    const binding = localToBinding.get(pascal) ?? localToBinding.get(tag);
    if (binding?.fromLibrary) {
      return { kind: 'library' as const, name: pascal, source: binding.source };
    }
    if (binding) {
      return { kind: 'local' as const, name: pascal, source: binding.source };
    }
    const libraryName = libraryLower.get(pascal.toLowerCase()) ?? libraryLower.get(tag.toLowerCase());
    if (libraryName) {
      return { kind: 'library' as const, name: libraryName, source: 'lib:intrinsic' };
    }
    if (/^[a-z][\w-]*$/.test(tag)) {
      return { kind: 'html' as const, name: tag };
    }
    return { kind: 'unknown' as const, name: pascal };
  }
}