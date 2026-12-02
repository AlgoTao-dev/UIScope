import type { UiscopeConfig } from '../types.js';
import type { LibraryStyleWhitelistEntry } from '../manifest/library-style-whitelist.js';
import type { UxComponentRole } from '../manifest/library-ux-taxonomy.js';

/** 组件库扩展 preset：合并进 UiscopeConfig，不侵入业务仓库 */
export interface UiscopePreset {
  id: string;
  /** 与 config.libraryImportSources 并集 */
  libraryImportSources?: string[];
  styleWhitelist?: readonly LibraryStyleWhitelistEntry[];
  /** 组件名 → UX 角色（设计库维护表） */
  componentRoles?: Record<string, UxComponentRole>;
  configPatch?: Partial<UiscopeConfig>;
}

export type PresetModule = { default: UiscopePreset } | UiscopePreset;