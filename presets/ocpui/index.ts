import type { UiscopePreset } from '../../src/config/preset-types.js';
import type { LibraryStyleWhitelistEntry } from '../../src/manifest/library-style-whitelist.js';
import type { UxComponentRole } from '../../src/manifest/library-ux-taxonomy.js';

const OCPUI_STYLE_WHITELIST: readonly LibraryStyleWhitelistEntry[] = [
  { className: 'ocp-form', category: 'form', surface: 'public', owner: 'Form', note: '表单根' },
  { className: 'ocp-form-action-bar', category: 'form', surface: 'public', owner: 'Form', note: '操作条组合' },
  { className: 'ocp-input', category: 'form', surface: 'public', owner: 'Input', note: '输入框根' },
  { className: 'ocp-select', category: 'form', surface: 'public', owner: 'Select', note: '选择器根' },
  { className: 'ocp-checkbox', category: 'form', surface: 'public', owner: 'Checkbox', note: '复选框' },
  { className: 'ocp-radio', category: 'form', surface: 'public', owner: 'Radio', note: '单选框' },
  { className: 'ocp-switch', category: 'form', surface: 'public', owner: 'Switch', note: '开关' },
  { className: 'ocp-table', category: 'data-display', surface: 'public', owner: 'Table', note: '表格' },
  { className: 'ocp-tabs', category: 'navigation', surface: 'public', owner: 'Tabs', note: '选项卡' },
  { className: 'ocp-modal', category: 'feedback', surface: 'public', owner: 'Modal', note: '对话框' },
  { className: 'ocp-drawer', category: 'feedback', surface: 'public', owner: 'Drawer', note: '抽屉' },
  { className: 'ocp-tag', category: 'data-display', surface: 'public', owner: 'Tag', note: '标签' },
  { className: 'ocp-card', category: 'layout', surface: 'public', owner: 'Card', note: '卡片' },
];

const OCPUI_COMPONENT_ROLES: Record<string, UxComponentRole> = {
  Flex: 'container',
  Grid: 'container',
  GridItem: 'container',
  Card: 'container',
  Drawer: 'container',
  Tabs: 'container',
  TabPane: 'container',
  Form: 'container',
  FormItem: 'container',
  Space: 'container',
  Collapse: 'container',
  CollapsePanel: 'container',
  Split: 'container',
  ResponsiveLayout: 'container',
  UiScenarioScope: 'container',
  AsyncContentShell: 'container',
  ConfigActionBar: 'container',
  SkeletonScene: 'container',
  Search: 'filter',
  SearchTrigger: 'filter',
  SegmentedControl: 'filter',
  TreeSelect: 'filter',
  TimePicker: 'filter',
  TimezoneSelect: 'filter',
  Cascader: 'filter',
  Transfer: 'filter',
  NavTrack: 'navigation',
  VirtualList: 'list',
  SimpleVirtualList: 'list',
  Timeline: 'list',
  ListTransition: 'list',
  Pagination: 'list',
  IconButton: 'form-control',
  Textarea: 'form-control',
  Switch: 'form-control',
  Radio: 'form-control',
  Checkbox: 'form-control',
  Rate: 'form-control',
  Upload: 'form-control',
  Typography: 'text',
  GradientText: 'display',
  Tag: 'display',
  Badge: 'display',
  Avatar: 'display',
  Image: 'media',
  Icon: 'display',
  Breadcrumb: 'navigation',
  Menu: 'navigation',
  Navbar: 'navigation',
  Steps: 'navigation',
  Dropdown: 'navigation',
  Tooltip: 'feedback',
  Spin: 'feedback',
  Toast: 'feedback',
  ContentLoading: 'feedback',
};

const OCPUI_CONFIG_PATCH = {
  frameworks: ['vue'] as const,
  onlyLibraryConsumers: true,
  ignore: ['**/ocpui-components.d.ts'],
  defaultEnhancements: ['feedback-states'] as const,
  thresholds: {
    style: {
      overrideRuleCount: 5,
      warnOrphanOverrides: true,
    },
    tree: {
      maxLibraryNestDepth: 5,
    },
    facet: {
      templateWarnRate: 0.65,
      multiFacetWarnCount: 4,
    },
  },
} satisfies Partial<import('../../src/types.js').UiscopeConfig>;

const preset: UiscopePreset = {
  id: 'ocpui',
  detectPackages: ['@ocpui/vue', '@ocpui/scan', '@ocpui/core', '@ocpui/vue-admin'],
  libraryImportSources: ['@ocpui/vue', '@ocpui/vue/', '~/components/ui/ocp'],
  styleWhitelist: OCPUI_STYLE_WHITELIST,
  componentRoles: OCPUI_COMPONENT_ROLES,
  configPatch: OCPUI_CONFIG_PATCH,
};

export default preset;