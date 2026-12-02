import path from 'node:path';
import type { ComponentTreeNode, FileComponentReport } from '../../types.js';
import type { UiscopeConfig } from '../../types.js';
import { parseJsxImports } from './parse-jsx-imports.js';

const TAG_RE = /<(\/?)([A-Za-z][\w.-]*)([^>]*)>/g;
const SELF_CLOSE = /\/>$/;

function isHtmlTag(tag: string): boolean {
  return tag === tag.toLowerCase() && tag.includes('-') === false;
}

function resolveTag(
  tag: string,
  bindings: ReturnType<typeof parseJsxImports>,
  libraryNames: Set<string>,
): Pick<ComponentTreeNode, 'kind' | 'name' | 'source'> {
  const binding = bindings.find((b) => b.local === tag);
  if (binding?.fromLibrary) {
    return { kind: 'library', name: tag, source: binding.source };
  }
  if (binding) return { kind: 'local', name: tag, source: binding.source };
  if (libraryNames.has(tag)) return { kind: 'library', name: tag, source: 'lib:intrinsic' };
  if (isHtmlTag(tag)) return { kind: 'html', name: tag };
  if (/^[A-Z]/.test(tag)) return { kind: 'unknown', name: tag };
  return { kind: 'html', name: tag };
}

export function buildReactComponentTree(
  filePath: string,
  source: string,
  config: UiscopeConfig,
  libraryNames: Set<string>,
): FileComponentReport {
  const bindings = parseJsxImports(source, config);
  const usesLibrary = bindings.some((b) => b.fromLibrary);
  const importSources = [...new Set(bindings.filter((b) => b.fromLibrary).map((b) => b.source))];

  const stack: ComponentTreeNode[] = [{ kind: 'root', name: path.basename(filePath), children: [] }];
  let match: RegExpExecArray | null;
  TAG_RE.lastIndex = 0;
  while ((match = TAG_RE.exec(source)) !== null) {
    const closing = match[1] === '/';
    const tag = match[2];
    const attrsChunk = match[3] ?? '';
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const resolved = resolveTag(tag, bindings, libraryNames);
    const node: ComponentTreeNode = { ...resolved, children: [] };
    if (!SELF_CLOSE.test(attrsChunk.trim()) && !attrsChunk.endsWith('/')) {
      stack[stack.length - 1]!.children.push(node);
      stack.push(node);
    } else {
      stack[stack.length - 1]!.children.push(node);
    }
  }

  return {
    file: filePath,
    usesLibrary,
    importSources,
    tree: stack[0]!,
  };
}

export function reactFileUsesLibrary(
  source: string,
  config: UiscopeConfig,
  libraryNames: Set<string>,
): boolean {
  if (parseJsxImports(source, config).some((b) => b.fromLibrary)) return true;
  for (const name of libraryNames) {
    const re = new RegExp(`<${name}[\\s/>]`);
    if (re.test(source)) return true;
  }
  return false;
}