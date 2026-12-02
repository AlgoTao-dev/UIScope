import { compileTemplate, parse as parseSfc } from '@vue/compiler-sfc';
import {
  type ElementNode,
  type TemplateChildNode,
  NodeTypes,
} from '@vue/compiler-dom';
import type { ComponentTreeNode, FileComponentReport } from '../types.js';
import type { UiscopeConfig } from '../types.js';
import { extractNodeAttrs } from './extract-node-attrs.js';
import { extractSfcHeaderComment, libraryComponentDoc } from './library-meta.js';
import { buildTagResolver, parseScriptImports } from './parse-imports.js';
import { analyzeTemplateHints } from './template-hints.js';

function walkTemplateChild(
  child: TemplateChildNode,
  resolve: ReturnType<typeof buildTagResolver>,
  libraryRoot: string,
): ComponentTreeNode | null {
  if (child.type === NodeTypes.ELEMENT) {
    return walkElement(child as ElementNode, resolve, libraryRoot);
  }
  if (child.type === NodeTypes.IF) {
    const union: ComponentTreeNode[] = [];
    for (const branch of child.branches) {
      for (const branchChild of branch.children) {
        const walked = walkTemplateChild(branchChild, resolve, libraryRoot);
        if (walked) union.push(walked);
      }
    }
    if (!union.length) return null;
    if (union.length === 1) return union[0]!;
    return { kind: 'html', name: 'if-union', children: union };
  }
  if (child.type === NodeTypes.FOR) {
    const union: ComponentTreeNode[] = [];
    for (const loopChild of child.children) {
      const walked = walkTemplateChild(loopChild, resolve, libraryRoot);
      if (walked) union.push(walked);
    }
    if (!union.length) return null;
    if (union.length === 1) return union[0]!;
    return { kind: 'html', name: 'for-union', children: union };
  }
  return null;
}

function walkElement(
  node: ElementNode,
  resolve: ReturnType<typeof buildTagResolver>,
  libraryRoot: string,
): ComponentTreeNode | null {
  if (node.tag === 'template') {
    const children: ComponentTreeNode[] = [];
    for (const child of node.children) {
      const walked = walkTemplateChild(child, resolve, libraryRoot);
      if (walked) children.push(walked);
    }
    return children.length
      ? { kind: 'html', name: 'template', attrs: extractNodeAttrs(node), children }
      : null;
  }

  const info = resolve(node.tag);
  const attrs = extractNodeAttrs(node);
  const children: ComponentTreeNode[] = [];
  for (const child of node.children) {
    const walked = walkTemplateChild(child, resolve, libraryRoot);
    if (walked) children.push(walked);
  }

  const libraryDoc =
    info.kind === 'library' ? libraryComponentDoc(libraryRoot, info.name) : undefined;

  return {
    kind: info.kind,
    name: info.name,
    source: info.source,
    attrs: Object.keys(attrs).length ? attrs : undefined,
    libraryDoc,
    children,
  };
}

export function buildFileComponentTree(
  filePath: string,
  source: string,
  config: UiscopeConfig,
  libraryComponentNames: Set<string>,
  libraryRoot: string,
): FileComponentReport | null {
  const { descriptor, errors } = parseSfc(source, { filename: filePath });
  if (errors.length) return null;

  const script =
    descriptor.scriptSetup?.content
    ?? descriptor.script?.content
    ?? '';
  const bindings = parseScriptImports(script, config);
  const usesLibrary = bindings.some((b) => b.fromLibrary);
  const importSources = [...new Set(bindings.filter((b) => b.fromLibrary).map((b) => b.source))];
  const fileDoc = extractSfcHeaderComment(source);
  const templateHints = analyzeTemplateHints(descriptor.template?.content);

  if (!descriptor.template) {
    return {
      file: filePath,
      usesLibrary,
      importSources,
      fileDoc,
      templateHints,
      tree: { kind: 'root', name: pathBasename(filePath), children: [] },
    };
  }

  const compiled = compileTemplate({
    filename: filePath,
    source: descriptor.template.content,
    id: filePath,
  });
  if (compiled.errors.length || !compiled.ast) {
    return {
      file: filePath,
      usesLibrary,
      importSources,
      fileDoc,
      templateHints,
      tree: { kind: 'root', name: pathBasename(filePath), children: [] },
    };
  }

  const resolve = buildTagResolver(bindings, libraryComponentNames);
  const templateChildren: ComponentTreeNode[] = [];
  for (const child of compiled.ast.children as TemplateChildNode[]) {
    const walked = walkTemplateChild(child, resolve, libraryRoot);
    if (walked) templateChildren.push(walked);
  }

  return {
    file: filePath,
    usesLibrary,
    importSources,
    fileDoc,
    templateHints,
    tree: {
      kind: 'root',
      name: pathBasename(filePath),
      children: templateChildren,
    },
  };
}

function pathBasename(file: string): string {
  const parts = file.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] ?? file;
}