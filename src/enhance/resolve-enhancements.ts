import type { UxEnhancementId, UxEnhancementOptionalId } from '../types.js';
import { OPTIONAL_ENHANCEMENT_IDS } from './registry.js';

export type ScanModeWithUx = 'facets' | 'all' | 'ux';

export function modeSupportsEnhancements(mode: string): mode is ScanModeWithUx {
  return mode === 'facets' || mode === 'all' || mode === 'ux';
}

export interface ResolveEnhancementsInput {
  mode: string;
  cliEnhance?: UxEnhancementOptionalId[];
  cliEnhanceAll?: boolean;
  configDefault?: UxEnhancementOptionalId[];
}

/** 单次扫描只解析一次；core-ux 在支持切面的 mode 下始终包含 */
export function resolveEnhancements(input: ResolveEnhancementsInput): UxEnhancementId[] {
  if (!modeSupportsEnhancements(input.mode)) return [];

  const optional = new Set<UxEnhancementOptionalId>();
  if (input.cliEnhanceAll) {
    for (const id of OPTIONAL_ENHANCEMENT_IDS) optional.add(id);
  } else {
    for (const id of input.configDefault ?? []) optional.add(id);
    for (const id of input.cliEnhance ?? []) optional.add(id);
  }

  return ['core-ux', ...optional];
}

export function parseEnhanceCliArgs(tokens: string[]): {
  ids: UxEnhancementOptionalId[];
  all: boolean;
  invalid: string[];
} {
  const ids: UxEnhancementOptionalId[] = [];
  const invalid: string[] = [];
  let all = false;
  const allowed = new Set(OPTIONAL_ENHANCEMENT_IDS);

  for (const raw of tokens) {
    for (const part of raw.split(',').map((s) => s.trim()).filter(Boolean)) {
      if (part === 'all') {
        all = true;
        continue;
      }
      if (allowed.has(part as UxEnhancementOptionalId)) {
        ids.push(part as UxEnhancementOptionalId);
      } else {
        invalid.push(part);
      }
    }
  }
  return { ids, all, invalid };
}