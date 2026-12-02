import type { ComponentTreeNode, FileComponentReport } from '../types.js';

function formatAttrs(attrs?: Record<string, string>): string {
  if (!attrs || !Object.keys(attrs).length) return '';
  const parts = Object.entries(attrs)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}="${v}"`);
  return parts.length ? ` {${parts.join(', ')}}` : '';
}

export function formatTreeNodeLines(node: ComponentTreeNode, indent: number): string[] {
  const pad = '  '.repeat(indent);
  const label =
    node.kind === 'library'
      ? `lib:${node.name}`
      : node.kind === 'local'
        ? `local:${node.name}`
        : node.kind === 'html'
          ? `html:${node.name}`
          : node.kind === 'root'
            ? node.name
            : `?${node.name}`;
  const src = node.source ? ` (${node.source})` : '';
  const attrs = formatAttrs(node.attrs);
  const lines = [`${pad}- \`${label}${src}${attrs}\``];
  if (node.libraryDoc) {
    const snippet = node.libraryDoc.split('\n').slice(0, 3).join(' ').trim().slice(0, 160);
    lines.push(`${pad}  - _库注释摘要_: ${snippet}${node.libraryDoc.length > 160 ? '…' : ''}`);
  }
  for (const child of node.children) {
    lines.push(...formatTreeNodeLines(child, indent + 1));
  }
  return lines;
}

function formatNode(node: ComponentTreeNode, indent: number): string[] {
  const pad = '  '.repeat(indent);
  const label =
    node.kind === 'library'
      ? `lib:${node.name}`
      : node.kind === 'local'
        ? `local:${node.name}`
        : node.kind === 'html'
          ? `html:${node.name}`
          : node.kind === 'root'
            ? node.name
            : `?${node.name}`;
  const src = node.source ? ` (${node.source})` : '';
  const attrs = formatAttrs(node.attrs);
  const lines = [`${pad}${label}${src}${attrs}`];
  if (node.libraryDoc) {
    lines.push(`${pad}  doc: ${node.libraryDoc.split('\n')[0]?.slice(0, 100)}`);
  }
  for (const child of node.children) {
    lines.push(...formatNode(child, indent + 1));
  }
  return lines;
}

export function formatFileTree(report: FileComponentReport): string {
  const header = `${report.file}${report.usesLibrary ? ' [uses library]' : ''}`;
  const body = formatNode(report.tree, 1);
  return [header, ...body].join('\n');
}

export function formatAllTrees(reports: FileComponentReport[], onlyLibrary: boolean): string {
  const filtered = onlyLibrary ? reports.filter((r) => r.usesLibrary) : reports;
  if (!filtered.length) return '[uiscope] 未找到使用设计库 的 Vue 文件';
  return filtered.map(formatFileTree).join('\n\n');
}