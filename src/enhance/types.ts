import type {
  FileComponentReport,
  FileFacetReport,
  UiscopeConfig,
  UxFinding,
} from '../types.js';
import type { UxRulePack } from './ux-rule-pack.js';

export interface EnhanceContext {
  cwd: string;
  config: UiscopeConfig;
  trees: FileComponentReport[];
  facetReports: FileFacetReport[];
  rulePack: UxRulePack;
}

export type EnhancementRunner = (ctx: EnhanceContext) => UxFinding[];

export function relFile(file: string): string {
  return file.replace(/\\/g, '/').split('/').slice(-3).join('/');
}

export function defaultActionTags(config: UiscopeConfig): Set<string> {
  const base = ['Button', 'IconButton', 'SiteButton', 'SiteButtonLink'];
  for (const t of config.consumerWrapperTags ?? []) {
    if (/button/i.test(t)) base.push(t);
  }
  for (const t of config.enhancements?.actionTags ?? []) base.push(t);
  return new Set(base);
}

export function defaultFeedbackTags(config: UiscopeConfig): Set<string> {
  const base = [
    'Empty',
    'SiteEmpty',
    'Spin',
    'Skeleton',
    'SkeletonScene',
    'AsyncContentShell',
    'ContentLoading',
    'SiteContentGate',
    'SiteLoadingSurface',
    'ErrorRetryState',
    'Alert',
  ];
  for (const t of config.enhancements?.feedbackTags ?? []) base.push(t);
  return new Set(base);
}