import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../config/load-config.js';
import { resolveOnlyLibraryConsumers } from '../config/resolve-scan-scope.js';

describe('resolveOnlyLibraryConsumers', () => {
  it('scans all vue when no library sources and no explicit flag', () => {
    expect(resolveOnlyLibraryConsumers({ ...DEFAULT_CONFIG })).toBe(false);
  });

  it('narrows when libraryImportSources configured', () => {
    expect(
      resolveOnlyLibraryConsumers({
        ...DEFAULT_CONFIG,
        libraryImportSources: ['@acme/ui'],
      }),
    ).toBe(true);
  });

  it('explicit false overrides library sources', () => {
    expect(
      resolveOnlyLibraryConsumers({
        ...DEFAULT_CONFIG,
        libraryImportSources: ['@acme/ui'],
        onlyLibraryConsumers: false,
      }),
    ).toBe(false);
  });
});