import type { FacetKind } from '../types.js';

export const DEFAULT_WORKBENCH_EXPECTATIONS: Array<{
  pathIncludes: string;
  requireFacetKinds: FacetKind[];
  label: string;
}> = [
  {
    pathIncludes: 'components/event',
    requireFacetKinds: ['filter-bar', 'list-region'],
    label: 'Event 工作台',
  },
  {
    pathIncludes: 'components/exmarket',
    requireFacetKinds: ['filter-bar', 'list-region'],
    label: '扩展市场工作台',
  },
  {
    pathIncludes: 'components/product',
    requireFacetKinds: ['filter-bar', 'list-region'],
    label: 'Product 工作台',
  },
  {
    pathIncludes: 'contamination',
    requireFacetKinds: ['filter-bar', 'list-region'],
    label: 'Contamination 公示',
  },
];