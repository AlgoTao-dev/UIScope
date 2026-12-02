export const CLI_NAME = 'uiscope';

export function cliBrandName(): string {
  return CLI_NAME;
}

export function cliTag(scope?: string): string {
  return scope ? `[${CLI_NAME}:${scope}]` : `[${CLI_NAME}]`;
}

export function isUxWarningLine(line: string): boolean {
  return line.includes('[uiscope:ux]');
}

export const CONFIG_FILE_CANDIDATES = [
  'uiscope.config.ts',
  'uiscope.config.mts',
  'uiscope.config.js',
  'uiscope.config.mjs',
] as const;

/** 自动发现（未传 --config 时）；字段经 normalizeLegacyScanConfig 并入 */
export const LEGACY_CONFIG_FILE_CANDIDATES = [
  'ocp-scan.config.ts',
  'ocp-scan.config.mts',
  'ocp-scan.config.js',
  'ocp-scan.config.mjs',
] as const;

export function defaultMaintenanceReportBasename(): string {
  return 'uiscope-maintenance-report.md';
}

export function defaultConfigHintBasename(): string {
  return 'uiscope.config.ts';
}