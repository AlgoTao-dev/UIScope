import type { ComponentTreeNode } from '../types.js';

export function walkTree(
  node: ComponentTreeNode,
  visit: (node: ComponentTreeNode, depth: number) => void,
  depth = 0,
): void {
  visit(node, depth);
  for (const child of node.children) walkTree(child, visit, depth + 1);
}

export function treeHasComponentName(tree: ComponentTreeNode, names: Set<string>): boolean {
  let found = false;
  walkTree(tree, (n) => {
    if (names.has(n.name)) found = true;
  });
  return found;
}

export function countRolesInTree(
  tree: ComponentTreeNode,
  match: (name: string, kind: ComponentTreeNode['kind']) => boolean,
): number {
  let n = 0;
  walkTree(tree, (node) => {
    if (match(node.name, node.kind)) n++;
  });
  return n;
}