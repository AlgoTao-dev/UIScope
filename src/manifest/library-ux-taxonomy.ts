/**
 * 设计库组件 UX 角色分类（库维护态，不含业务组件名）
 */
export type UxComponentRole =
  | 'container'
  | 'filter'
  | 'list'
  | 'form-control'
  | 'text'
  | 'media'
  | 'navigation'
  | 'feedback'
  | 'display';

/** 原生 Vue/React 常用组件语义（与 @ocpui/scan 默认 ROLE_MAP 对齐，不含设计库专有组件） */
const BASE_ROLE_MAP: Record<string, UxComponentRole> = {
  Button: 'form-control',
  Input: 'filter',
  Select: 'filter',
  Search: 'filter',
  Textarea: 'form-control',
  Empty: 'feedback',
  Modal: 'container',
  Table: 'list',
};

let presetRoleMap: Record<string, UxComponentRole> = {};

export function registerComponentRoles(map: Record<string, UxComponentRole>): void {
  presetRoleMap = { ...presetRoleMap, ...map };
}

export function resetComponentRolesForTests(): void {
  presetRoleMap = {};
}

const HTML_ROLE: Record<string, UxComponentRole> = {
  form: 'container',
  fieldset: 'container',
  section: 'container',
  article: 'container',
  aside: 'container',
  nav: 'navigation',
  ul: 'list',
  ol: 'list',
  li: 'list',
  table: 'list',
  img: 'media',
  picture: 'media',
  video: 'media',
  input: 'form-control',
  textarea: 'form-control',
  select: 'form-control',
  button: 'form-control',
  p: 'text',
  span: 'text',
  h1: 'text',
  h2: 'text',
  h3: 'text',
  h4: 'text',
  h5: 'text',
  h6: 'text',
};

function roleMap(): Record<string, UxComponentRole> {
  return { ...BASE_ROLE_MAP, ...presetRoleMap };
}

export function uxRoleForComponent(name: string, kind: 'library' | 'local' | 'html' | 'unknown'): UxComponentRole | undefined {
  if (kind === 'html') return HTML_ROLE[name.toLowerCase()];
  return roleMap()[name];
}

/** 布局/语义 class 关键词（用于切面类型推断，非业务 class） */
export const LAYOUT_CLASS_HINTS = {
  grid: ['grid', 'mosaic', 'auto-fill', 'minmax', 'grid-template', 'columns'],
  list: ['list', 'index', 'compact', 'stack', 'rail', 'timeline', 'table', 'rows'],
  filter: ['filter', 'facet', 'toolbar', 'wb-filter', 'search', 'seg', 'track'],
  mixed: ['card', 'media', 'figure', 'shot', 'thumb', 'hero', 'banner'],
  form: ['form', 'field', 'input-line'],
} as const;

export type LayoutHint = keyof typeof LAYOUT_CLASS_HINTS;

export function layoutHintsFromClass(classValue: string | undefined): LayoutHint[] {
  if (!classValue) return [];
  const lower = classValue.toLowerCase();
  const tokens = lower.split(/[\s:]+/);
  const hits = new Set<LayoutHint>();
  for (const hint of Object.keys(LAYOUT_CLASS_HINTS) as LayoutHint[]) {
    const keys = LAYOUT_CLASS_HINTS[hint];
    if (keys.some((k) => lower.includes(k) || tokens.some((t) => t.includes(k)))) {
      hits.add(hint);
    }
  }
  return [...hits];
}

export function classKeywordFingerprint(classValue: string | undefined): string[] {
  if (!classValue) return [];
  return classValue
    .toLowerCase()
    .split(/[\s:]+/)
    .filter((t) => t.length > 1)
    .sort()
    .slice(0, 12);
}