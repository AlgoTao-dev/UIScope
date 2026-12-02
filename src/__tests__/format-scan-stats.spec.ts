import { describe, expect, it } from 'vitest';
import { formatScanStatsBanner } from '../report/format-scan-stats.js';

describe('formatScanStatsBanner', () => {
  it('includes scan totals and issue file count', () => {
    const line = formatScanStatsBanner({
      stats: {
        vueFilesScanned: 90,
        vueFilesLibraryConsumers: 90,
        reactFilesScanned: 0,
        reactFilesLibraryConsumers: 0,
        cssFilesScanned: 0,
        facetRegions: 98,
        uxFindings: 3,
      },
      trees: [{}, {}, {}] as never,
      facetReports: [
        { file: '/a.vue', facetCount: 2, avgTemplatingRate: 0, facets: [] },
        { file: '/b.vue', facetCount: 0, avgTemplatingRate: 0, facets: [] },
      ],
      uxFindings: [
        { file: '/a.vue' } as never,
        { file: '/a.vue' } as never,
        { file: '/c.vue' } as never,
      ],
      warnings: ['[uiscope:ux] warn'],
    });
    expect(line).toContain('Vue 90');
    expect(line).toContain('UX 发现 3（2 个文件）');
    expect(line).toContain('（1 个文件含切面）');
  });
});