import { DEFAULT_FACET_THRESHOLDS } from '../config/defaults.js';
import type {
  ComponentTreeNode,
  FacetRegion,
  FacetScanConfig,
  FileFacetReport,
  UiscopeFacetThresholds,
  TemplatePatternSignal,
} from '../types.js';
import { buildUxRoleResolver, type UxRoleFn, type UxRoleKind } from '../manifest/consumer-wrapper-roles.js';
import type { UiscopeConfig } from '../types.js';
import {
  classKeywordFingerprint,
  layoutHintsFromClass,
  type LayoutHint,
  uxRoleForComponent,
  type UxComponentRole,
} from '../manifest/library-ux-taxonomy.js';

function defaultRoleFn(name: string, kind: UxRoleKind): UxComponentRole | undefined {
  return uxRoleForComponent(name, kind);
}

function nodeRoleKind(node: ComponentTreeNode): UxRoleKind {
  if (node.kind === 'root') return 'unknown';
  return node.kind;
}

export const DEFAULT_FACET_CONFIG: FacetScanConfig = facetSlice(DEFAULT_FACET_THRESHOLDS);

export function facetSlice(t: UiscopeFacetThresholds): FacetScanConfig {
  return {
    minSubtreeNodes: t.minSubtreeNodes,
    minInteractiveControls: t.minInteractiveControls,
    minFacetComponents: t.minFacetComponents,
    minRepeatedSiblings: t.minRepeatedSiblings,
    classOverlapRatio: t.classOverlapRatio,
  };
}

interface SubtreeStats {
  nodeCount: number;
  byRole: Partial<Record<UxComponentRole, number>>;
  layoutHints: Set<LayoutHint>;
  depth: number;
}

function collectStats(node: ComponentTreeNode, depth: number, roleFn: UxRoleFn): SubtreeStats {
  const stats: SubtreeStats = {
    nodeCount: 1,
    byRole: {},
    layoutHints: new Set(),
    depth,
  };
  const role = roleFn(node.name, nodeRoleKind(node));
  if (role) stats.byRole[role] = (stats.byRole[role] ?? 0) + 1;
  const cls = node.attrs?.class ?? node.attrs?.['custom-class'];
  for (const h of layoutHintsFromClass(cls)) stats.layoutHints.add(h);

  for (const child of node.children) {
    const sub = collectStats(child, depth + 1, roleFn);
    stats.nodeCount += sub.nodeCount;
    stats.depth = Math.max(stats.depth, sub.depth);
    for (const [k, v] of Object.entries(sub.byRole)) {
      const key = k as UxComponentRole;
      stats.byRole[key] = (stats.byRole[key] ?? 0) + v;
    }
    for (const h of sub.layoutHints) stats.layoutHints.add(h);
  }
  return stats;
}

function interactiveCount(stats: SubtreeStats): number {
  const f = stats.byRole.filter ?? 0;
  const fc = stats.byRole['form-control'] ?? 0;
  return f + fc;
}

function structuralSignature(node: ComponentTreeNode, roleFn: UxRoleFn): string {
  const role = roleFn(node.name, nodeRoleKind(node)) ?? 'x';
  const cls = classKeywordFingerprint(node.attrs?.class).join(',');
  const childOcp = node.children
    .filter((c) => c.kind === 'library')
    .map((c) => c.name)
  .sort()
    .join('+');
  return `${node.kind}:${node.name}:${role}:${cls}:${childOcp}`;
}

function classOverlap(a: string[], b: string[]): number {
  if (!a.length && !b.length) return 1;
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const inter = a.filter((x) => setB.has(x)).length;
  return inter / Math.max(a.length, b.length);
}

function analyzeTemplatePatterns(
  container: ComponentTreeNode,
  config: FacetScanConfig,
  roleFn: UxRoleFn,
): TemplatePatternSignal[] {
  const children = flattenStructuralChildren(container);
  if (children.length < config.minRepeatedSiblings) return [];

  const signatures = children.map((c) => structuralSignature(c, roleFn));
  const classFps = children.map((c) => classKeywordFingerprint(c.attrs?.class));

  const groups = new Map<string, number[]>();
  signatures.forEach((sig, i) => {
    const list = groups.get(sig) ?? [];
    list.push(i);
    groups.set(sig, list);
  });

  const signals: TemplatePatternSignal[] = [];

  for (const [sig, indices] of groups) {
    if (indices.length < config.minRepeatedSiblings) continue;
    const rate = indices.length / children.length;
    signals.push({
      kind: 'repeated-sibling',
      signature: sig,
      count: indices.length,
      templatingRate: Math.round(rate * 1000) / 1000,
      positions: indices,
      note: `同级 ${indices.length}/${children.length} 结构签名一致`,
    });
  }

  const headN = Math.min(2, children.length);
  const tailN = Math.min(2, children.length);
  if (children.length >= config.minRepeatedSiblings + headN + tailN) {
    const headSig = structuralSignature(children[0], roleFn);
    const tailSig = structuralSignature(children[children.length - 1], roleFn);
    if (headSig === tailSig) {
      const headCls = classFps[0];
      const tailCls = classFps[classFps.length - 1];
      if (classOverlap(headCls, tailCls) >= config.classOverlapRatio) {
        signals.push({
          kind: 'head-tail-mirror',
          signature: headSig,
          count: 2,
          templatingRate: 1,
          positions: [0, children.length - 1],
          note: '容器首尾子节点结构+样式关键词雷同，疑似列表项模板或页眉页脚重复',
        });
      }
    }
  }

  for (let i = 0; i < children.length - 1; i++) {
    for (let j = i + 1; j < children.length; j++) {
      if (signatures[i] !== signatures[j]) continue;
      if (classOverlap(classFps[i], classFps[j]) >= config.classOverlapRatio && j - i >= 1) {
        const exists = signals.some((s) => s.kind === 'similar-style-cluster' && s.signature === signatures[i]);
        if (!exists) {
          signals.push({
            kind: 'similar-style-cluster',
            signature: signatures[i],
            count: 2,
            templatingRate: 0.5,
            positions: [i, j],
            note: '非相邻但样式关键词重叠的结构重复',
          });
        }
      }
    }
  }

  return signals;
}

function flattenStructuralChildren(node: ComponentTreeNode): ComponentTreeNode[] {
  const out: ComponentTreeNode[] = [];
  for (const child of node.children) {
    if (child.name === 'template' && child.children.length) {
      out.push(...child.children);
    } else {
      out.push(child);
    }
  }
  return out;
}

function inferFacetKind(
  stats: SubtreeStats,
  layoutHints: LayoutHint[],
  node: ComponentTreeNode,
): FacetRegion['kind'] {
  const filters = stats.byRole.filter ?? 0;
  const lists = stats.byRole.list ?? 0;
  const forms = stats.byRole['form-control'] ?? 0;
  const media = stats.byRole.media ?? 0;
  const text = stats.byRole.text ?? 0;

  if (layoutHints.includes('filter') || filters >= 2) return 'filter-bar';
  if (lists >= 1 || layoutHints.includes('list')) return 'list-region';
  if (layoutHints.includes('grid')) return 'grid-region';
  if (node.name === 'Form' || layoutHints.includes('form')) return 'form-region';
  if (media >= 1 && text >= 2 || layoutHints.includes('mixed')) return 'mixed-media';
  if (forms >= 3 && filters === 0) return 'action-cluster';
  if (node.kind === 'library' && ['Modal', 'Tabs', 'Drawer'].includes(node.name)) return 'composite-chrome';
  return 'interactive-surface';
}

function qualifiesAsFacetRoot(
  stats: SubtreeStats,
  config: FacetScanConfig,
  node: ComponentTreeNode,
  roleFn: UxRoleFn,
): boolean {
  const interact = interactiveCount(stats);
  if (stats.nodeCount >= config.minFacetComponents) return true;
  if (stats.nodeCount >= config.minSubtreeNodes) return true;
  if (interact >= config.minInteractiveControls) return true;
  if ((stats.byRole.filter ?? 0) >= 2) return true;
  if ((stats.byRole.list ?? 0) >= 1) return true;
  if (node.kind === 'library' && roleFn(node.name, 'library') === 'container' && stats.nodeCount >= 4) {
    return true;
  }
  return false;
}

function walkFacetCandidates(
  node: ComponentTreeNode,
  path: string,
  config: FacetScanConfig,
  parentCaptured: boolean,
  facets: FacetRegion[],
  depth: number,
  roleFn: UxRoleFn,
): void {
  const stats = collectStats(node, 0, roleFn);
  const layoutHints = [...stats.layoutHints];
  const qualified = qualifiesAsFacetRoot(stats, config, node, roleFn);

  let captured = false;
  if (qualified && (!parentCaptured || depth <= 1)) {
    const children = flattenStructuralChildren(node);
    const templateSignals = analyzeTemplatePatterns(node, config, roleFn);
    const templatingRate =
      templateSignals.length
        ? Math.max(...templateSignals.map((s) => s.templatingRate))
        : 0;

    facets.push({
      id: path || 'root',
      anchorNode: `${node.kind}:${node.name}`,
      kind: inferFacetKind(stats, layoutHints, node),
      layoutHints,
      depth,
      stats: {
        nodes: stats.nodeCount,
        interactiveControls: interactiveCount(stats),
        roles: stats.byRole,
      },
      templatingRate,
      templateSignals,
      aria: pickAria(node),
    });
    captured = true;
  }

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    const childPath = `${path}/${child.kind}:${child.name}[${i}]`;
    walkFacetCandidates(child, childPath, config, captured || parentCaptured, facets, depth + 1, roleFn);
  }
}

function pickAria(node: ComponentTreeNode): Record<string, string> | undefined {
  if (!node.attrs) return undefined;
  const keys = ['role', 'aria-label', 'aria-labelledby', 'aria-describedby', 'alt', 'title'];
  const out: Record<string, string> = {};
  for (const k of keys) {
    if (node.attrs[k]) out[k] = node.attrs[k];
  }
  return Object.keys(out).length ? out : undefined;
}

export function analyzeFileFacets(
  file: string,
  tree: ComponentTreeNode,
  config: FacetScanConfig = DEFAULT_FACET_CONFIG,
  scanConfig?: UiscopeConfig,
  roleFn?: UxRoleFn,
): FileFacetReport {
  const resolve = roleFn ?? (scanConfig ? buildUxRoleResolver(scanConfig) : defaultRoleFn);
  const facets: FacetRegion[] = [];
  walkFacetCandidates(tree, '', config, false, facets, 0, resolve);

  const deduped = dedupeOverlappingFacets(facets);
  const avgTemplate =
    deduped.length
      ? deduped.reduce((s, f) => s + f.templatingRate, 0) / deduped.length
      : 0;

  return {
    file,
    facetCount: deduped.length,
    avgTemplatingRate: Math.round(avgTemplate * 1000) / 1000,
    facets: deduped,
  };
}

/** 去掉完全被父切面包含且同类的小切面 */
function dedupeOverlappingFacets(facets: FacetRegion[]): FacetRegion[] {
  const sorted = [...facets].sort((a, b) => b.stats.nodes - a.stats.nodes);
  const kept: FacetRegion[] = [];
  for (const f of sorted) {
    const dominated = kept.some(
      (k) => k.id.length < f.id.length && f.id.startsWith(k.id) && k.kind === f.kind && f.stats.nodes <= k.stats.nodes * 0.6,
    );
    if (!dominated) kept.push(f);
  }
  return kept.sort((a, b) => a.id.localeCompare(b.id));
}