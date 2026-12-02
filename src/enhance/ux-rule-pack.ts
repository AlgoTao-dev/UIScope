import fs from 'node:fs';
import path from 'node:path';
import { createJiti } from 'jiti';
import type { UiscopeConfig } from '../types.js';

export interface UxRulePack {
  /** 禁用的 ruleId，如 filter-bar-missing-action */
  disabledRules?: string[];
}

export const DEFAULT_UX_RULE_PACK: UxRulePack = {
  disabledRules: [],
};

export function mergeRulePack(base: UxRulePack, patch?: Partial<UxRulePack>): UxRulePack {
  if (!patch) return base;
  const disabled = new Set([...(base.disabledRules ?? []), ...(patch.disabledRules ?? [])]);
  return { disabledRules: [...disabled] };
}

export function isRuleEnabled(pack: UxRulePack, ruleId: string): boolean {
  return !(pack.disabledRules ?? []).includes(ruleId);
}

export async function resolveUxRulePack(cwd: string, config: UiscopeConfig): Promise<UxRulePack> {
  const inline = config.enhancements?.rulePack;
  let pack = mergeRulePack(DEFAULT_UX_RULE_PACK, inline);

  const file = config.enhancements?.rulePackPath;
  if (!file) return pack;

  const abs = path.isAbsolute(file) ? file : path.resolve(cwd, file);
  if (!fs.existsSync(abs)) return pack;

  const jiti = createJiti(cwd, { interopDefault: true });
  const mod = (await jiti.import(abs)) as { default?: Partial<UxRulePack>; rulePack?: Partial<UxRulePack> };
  const loaded = mod.default ?? mod.rulePack;
  if (loaded) pack = mergeRulePack(pack, loaded);
  return pack;
}