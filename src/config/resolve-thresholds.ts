import type { UiscopeConfig, UiscopeThresholds } from '../types.js';
import { DEFAULT_THRESHOLDS, mergeThresholds } from './defaults.js';

export function resolveThresholds(config: UiscopeConfig): UiscopeThresholds {
  let merged = mergeThresholds(DEFAULT_THRESHOLDS, config.thresholds);
  if (config.overrideThreshold != null) {
    merged = mergeThresholds(merged, {
      style: { overrideRuleCount: config.overrideThreshold },
    });
  }
  return merged;
}