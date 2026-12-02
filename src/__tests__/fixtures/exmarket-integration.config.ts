import type { UiscopeConfig } from '../../types.js';

export default {
  roots: ['app'],
  ignore: ['**/node_modules/**', '**/.nuxt/**', '**/.output/**'],
  presets: ['ocpui'],
  libraryImportSources: ['@ocpui/vue', '~/components/ui/ocp'],
  libraryRoots: ['../../packages/ocpui/core/vue'],
  onlyLibraryConsumers: true,
  consumerWrapperTags: ['SiteEmpty', 'SiteButton', 'SiteButtonLink', 'FlowWorkbenchFilter'],
  thresholds: {
    style: {
      overrideRuleCount: 6,
      excludeGlobs: ['**/assets/css/site-layout.css'],
      warnOrphanOverrides: false,
    },
    tree: { maxLibraryNestDepth: 6 },
  },
} satisfies Partial<UiscopeConfig>;