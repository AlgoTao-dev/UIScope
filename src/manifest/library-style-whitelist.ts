/**
 * 设计库对外样式面白名单（组件开放给消费者叠写/引用的类名）
 * 与库内主题真源分离；消费方扫描以此为准，不混入业务项目语义。
 */
export type LibraryStyleSurface = 'public' | 'internal';

export type LibraryStyleCategory =
  | 'button'
  | 'empty'
  | 'form'
  | 'navigation'
  | 'feedback'
  | 'layout'
  | 'data-display'
  | 'theme-token';

export interface LibraryStyleWhitelistEntry {
  className: string;
  category: LibraryStyleCategory;
  surface: LibraryStyleSurface;
  /** 主要承载组件（PascalCase） */
  owner: string;
  note: string;
}

/** 通用组件 class（与具体设计库无关）；设计库专有类由 preset 注入 */
const GENERIC_STYLE_WHITELIST: readonly LibraryStyleWhitelistEntry[] = [
  { className: 'btn', category: 'button', surface: 'public', owner: 'Button', note: '按钮根类；经 customClass 或 DOM 暴露' },
  { className: 'btn-primary', category: 'button', surface: 'public', owner: 'Button', note: 'variant=primary' },
  { className: 'btn-secondary', category: 'button', surface: 'public', owner: 'Button', note: 'variant=secondary' },
  { className: 'btn-text', category: 'button', surface: 'public', owner: 'Button', note: 'variant=text' },
  { className: 'btn-ghost', category: 'button', surface: 'public', owner: 'Button', note: 'variant=ghost' },
  { className: 'btn-danger', category: 'button', surface: 'public', owner: 'Button', note: 'variant=danger' },
  { className: 'btn-success', category: 'button', surface: 'public', owner: 'Button', note: 'variant=success' },
  { className: 'btn-sm', category: 'button', surface: 'public', owner: 'Button', note: 'size=sm' },
  { className: 'btn-lg', category: 'button', surface: 'public', owner: 'Button', note: 'size=lg' },
  { className: 'btn-full-width', category: 'button', surface: 'public', owner: 'Button', note: 'fullWidth' },
  { className: 'btn--loading', category: 'button', surface: 'internal', owner: 'Button', note: '提交中态' },
  { className: 'btn-content', category: 'button', surface: 'internal', owner: 'Button', note: '内容槽包裹' },
  { className: 'btn-arrow', category: 'button', surface: 'internal', owner: 'Button', note: '箭头装饰' },
  { className: 'tool-button', category: 'button', surface: 'public', owner: 'Button', note: 'variant=icon' },
  { className: 'tool-button-sm', category: 'button', surface: 'public', owner: 'Button', note: 'icon sm' },
  { className: 'tool-button-lg', category: 'button', surface: 'public', owner: 'Button', note: 'icon lg' },
  { className: 'empty', category: 'empty', surface: 'public', owner: 'Empty', note: '空态根' },
  { className: 'empty-sm', category: 'empty', surface: 'public', owner: 'Empty', note: 'size=sm' },
  { className: 'empty-lg', category: 'empty', surface: 'public', owner: 'Empty', note: 'size=lg' },
  { className: 'empty-footer', category: 'empty', surface: 'public', owner: 'Empty', note: 'footer 槽容器' },
  { className: 'empty-title', category: 'empty', surface: 'public', owner: 'Empty', note: '标题' },
  { className: 'empty-description', category: 'empty', surface: 'public', owner: 'Empty', note: '描述' },
  { className: 'empty-icon', category: 'empty', surface: 'public', owner: 'Empty', note: '图标区' },
  { className: 'empty-content', category: 'empty', surface: 'public', owner: 'Empty', note: '默认内容槽' },
  { className: 'empty-default-icon', category: 'empty', surface: 'internal', owner: 'Empty', note: '内置 SVG' },
  { className: 'empty__inner', category: 'empty', surface: 'internal', owner: 'Empty', note: '内层布局' },
];

let runtimeWhitelist: LibraryStyleWhitelistEntry[] = [...GENERIC_STYLE_WHITELIST];

export function registerStyleWhitelist(entries: readonly LibraryStyleWhitelistEntry[]): void {
  const known = new Set(runtimeWhitelist.map((e) => e.className));
  for (const e of entries) {
    if (!known.has(e.className)) {
      runtimeWhitelist.push(e);
      known.add(e.className);
    }
  }
}

export function resetStyleWhitelistForTests(): void {
  runtimeWhitelist = [...GENERIC_STYLE_WHITELIST];
}

/** 当前生效白名单（generic + preset） */
export const LIBRARY_STYLE_WHITELIST_CORE: readonly LibraryStyleWhitelistEntry[] = GENERIC_STYLE_WHITELIST;

export function getActiveStyleWhitelist(): readonly LibraryStyleWhitelistEntry[] {
  return runtimeWhitelist;
}

export function whitelistClassNames(surface?: LibraryStyleSurface): string[] {
  const base = getActiveStyleWhitelist();
  const list = surface ? base.filter((e) => e.surface === surface) : base;
  return list.map((e) => e.className);
}

export function whitelistByClass(className: string): LibraryStyleWhitelistEntry | undefined {
  return getActiveStyleWhitelist().find((e) => e.className === className);
}