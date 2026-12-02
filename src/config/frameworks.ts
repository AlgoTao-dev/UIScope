import type { UiscopeConfig, UiscopeFramework } from '../types.js';

export const DEFAULT_FRAMEWORKS: UiscopeFramework[] = ['vue', 'react'];

export function resolveFrameworks(
  config: UiscopeConfig,
  cliFrameworks?: UiscopeFramework[],
): UiscopeFramework[] {
  const fromCli = cliFrameworks?.length ? cliFrameworks : undefined;
  const fromConfig = config.frameworks?.length ? config.frameworks : undefined;
  const resolved = fromCli ?? fromConfig ?? DEFAULT_FRAMEWORKS;
  return [...new Set(resolved)];
}

export function frameworkIncludes(
  frameworks: UiscopeFramework[],
  target: UiscopeFramework,
): boolean {
  return frameworks.includes(target);
}