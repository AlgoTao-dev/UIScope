import type { UiscopeConfig } from '../types.js';
import { uxRoleForComponent, type UxComponentRole } from './library-ux-taxonomy.js';

export const BUILTIN_WRAPPER_ROLES: Record<string, UxComponentRole> = {
  SiteButton: 'form-control',
  SiteButtonLink: 'form-control',
  FlowWorkbenchFilter: 'filter',
  SiteEmpty: 'feedback',
  SitePanel: 'container',
  PageContainer: 'container',
};

export type UxRoleKind = 'library' | 'local' | 'html' | 'unknown';

export type UxRoleFn = (name: string, kind: UxRoleKind) => UxComponentRole | undefined;

export function buildUxRoleResolver(config: UiscopeConfig): UxRoleFn {
  const overrides = config.enhancements?.wrapperRoles ?? {};
  const tags = new Set(config.consumerWrapperTags ?? []);

  return (name: string, kind: UxRoleKind) => {
    const mapped = overrides[name] ?? BUILTIN_WRAPPER_ROLES[name];
    if (mapped && (kind === 'unknown' || kind === 'local' || tags.has(name))) return mapped;

    if (kind === 'unknown' || kind === 'local') {
      if (/Empty(State)?$/i.test(name)) return 'feedback';
      if (/Filter/i.test(name)) return 'filter';
      if (/Button/i.test(name)) return 'form-control';
      if (tags.has(name) && mapped) return mapped;
    }

    return uxRoleForComponent(name, kind);
  };
}