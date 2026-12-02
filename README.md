# UIScope

面向 **Vue 3** 与 **React（JSX/TSX）** 的**只读、非侵入**界面静态扫描：组件组合树、内置类样式重载（含溯源链）、**UI/UX 切面**（布局 / 模板化 / 多区域）、契约类 **UX 规则**与可选增强。可接入 CI，支持 JSON 与 Markdown 报告；不修改业务源码、不强制在应用仓落配置文件。

## 非侵入原则

| 约定 | 说明 |
| --- | --- |
| 只读 | 仅解析现有 SFC/CSS/JSX，不写回业务目录 |
| 零配置可用 | 未提供配置时扫描 `roots`（默认 `src`）下**全部** Vue/React；`uiscope ux --root app/foo --json` 即可 |
| 纯 CLI | `--no-config` 禁止自动读取本地配置文件；设计库、阈值、封装标签等一律用旗标 |
| 配置可选 | 配置文件仅在**你主动添加**或 `--config <路径>` 时生效；兼容旧文件名时会自动发现并规范化字段 |
| 设计库 | CLI `--preset <id>` 一次加载；默认值在 `presets/<id>/` 的 `configPatch`，**不必**在应用仓建配置文件 |
| 扩展外置 | 组件库白名单/角色/import 源**仅**经 preset 注入；**core 源码不登记任何具体库名**（见 `presets/`） |
| CI 自选 | 门禁由团队在流水线中自行添加，工具不注入 hook |

## 安装

```bash
pnpm add -D @uiscope/core
```

单包发布：`uiscope` CLI、Vue/React 适配器（`@uiscope/core/vue|react`）、可选设计库 preset（`presets/<id>/`，配置启用后才加载）。无需再装 `@uiscope/vue` / `@uiscope/react` 等独立包。

CLI 入口为 `uiscope`。

### 调用约定

在**已安装** `@uiscope/core` 的目录（应用或库根）下，**一律直接使用** `uiscope` 子命令，不通过包管理器 filter 或间接 npm 脚本包装；`node node_modules/@uiscope/core/bin/uiscope.js` 仅调试时使用。

```bash
# 应用 package.json 已声明 devDependency 时
cd apps/web
uiscope all --fail-on-warn
```

未将依赖装进当前包时，用一次性包装（仍只这一条命令形态）：

```bash
pnpm exec uiscope all --root app
```

### 纯 CLI（推荐，无应用仓配置）

| 场景 | 命令 |
| --- | --- |
| 通用结构/UX | `uiscope ux --root app` |
| 设计库消费方门禁 | `uiscope all --preset <id> --root app --fail-on-warn` |
| 强制纯旗标、不读任何本地配置 | 加 `--no-config` |

`--preset` 从包内 `presets/<id>/` 或 npm 扩展包加载白名单、import 源与默认阈值（见 `presets/README.md`）。

站点封装名、单文件皮肤排除等**业务差异**用 CLI 覆盖即可，例如 `--consumer-wrapper SiteButton --style-exclude '**/site-layout.css'`，不必新增配置文件。

## CLI 用法

```bash
uiscope [子命令] [选项]
uiscope -h
```

### 子命令

| 子命令 | 作用 |
| --- | --- |
| `tree` | 视图嵌套树（库组件 / 本地封装 / HTML）；配置了 `libraryImportSources` 或 `onlyLibraryConsumers` 时默认**仅设计库消费方** |
| `styles` | 消费方 CSS 对白名单内置类的重载统计 + 溯源链 |
| `facets` | 切面 + **core-ux** 契约（筛选/表单/列表完备性） |
| `ux` | 切面 + UX 规则；**默认跳过样式**（单次视图解析，快） |
| `all` | 树 + 样式 + 切面 + core-ux（**默认子命令**） |
| `report` | 多场景维护向 Markdown（白名单表、场景对比、树/样式/切面、告警汇总） |
| `read` | 已落盘报告：**条数统计**或 **JSON 区段 / Markdown 行范围**切片（大报告勿整文件读入 Agent） |

### 选项

| 选项 | 适用 | 说明 |
| --- | --- | --- |
| `--root <dir>` | tree / styles / facets / all / ux | 扫描根目录，相对 `cwd`；可**重复**指定多个根 |
| `--fail-on-warn` | 除 report / read 外 | 存在告警时退出码 `1`（CI 门禁） |
| `--all-files` | 除 report / read 外 | 扫描 roots 下全部视图文件（覆盖消费方收窄） |
| `--include-non-ocp` | 同上 | 历史兼容旗标：等同 `--all-files` |
| `--library-consumers-only` | 同上 | 仅扫消费设计库的文件（需 `libraryImportSources` 或 preset） |
| `--framework <vue\|react>` | 扫描子命令 | 参与扫描的框架，可重复；省略时默认 **vue + react** |
| `--preset <id\|@pkg>` | 扫描子命令 | 短 id → 包内 `presets/<id>/` 或外置 npm 包（可重复） |
| `--json` | 除 report / read 外 | 输出完整 `ScanResult` JSON（不写终端摘要） |
| `--threshold <n>` | styles / all | 覆盖 `thresholds.style.overrideRuleCount` |
| `--config <file>` | 除 report / read 外 | 显式加载配置文件 |
| `--no-config` | 扫描子命令 | 不自动发现 `uiscope.config.ts` 等本地配置（纯 CLI） |
| `--library-root <dir>` | 扫描子命令 | 设计库源码根，可重复；部分 preset 可在未指定时自动推断 |
| `--library-import <p>` | 扫描子命令 | import 消费方前缀，可重复（通常由 preset 提供） |
| `--consumer-wrapper <tag>` | 扫描子命令 | 站点封装组件名，可重复 |
| `--ignore <glob>` | 扫描子命令 | 追加 fast-glob 忽略，可重复 |
| `--nest-depth <n>` | 扫描子命令 | 库嵌套深度告警线 |
| `--template-warn-rate` / `--multi-facet-warn` | 扫描子命令 | 切面模板化 / 多切面阈值 |
| `--no-warn-orphan-styles` | styles / all | 关闭无模板锚点的样式重载告警 |
| `--style-exclude <glob>` | styles / all | 追加排除样式 glob，可重复；合并进 `thresholds.style.excludeGlobs` |
| `--out <file>` | **report / ux / facets** | `report` 默认 `uiscope-maintenance-report.md`；`ux` / `facets` 写 Markdown 并生成**同名 `.json`** |
| `--facet-limit <n>` | facets / all / ux / report | 切面**按文件**列表条数：`0` = 全量；省略时终端默认 **12**、`report` 内 Markdown 默认 **15** |
| `--enhance <id>` | facets / all / ux | 可选增强：`feedback-states` `hollow-shell` `page-rollup` `facet-hygiene` `form-a11y` `action-semantics` `list-templating` `i18n-hints`（或 `--enhance all`） |
| `--enhance-all` | 同上 | 启用全部可选增强 |
| `--with-styles` | **ux** | 在 ux 模式下额外跑样式扫描 |
| `--quiet`, `-q` | 扫描子命令 | 关闭 stderr 进度（默认 TTY 显示阶段与 `current/total`） |
| `--file <path>` | **read** | 报告路径（`.json` 或 `.md`） |
| `--section <name>` | **read** | JSON 区段：`trees` `facetReports` `uxFindings` `styleOverrides` `styleChains` `warnings` `enhancementsRun` 等 |
| `--offset` / `--limit` | **read** | 区段切片下标与条数 |
| `--lines <start-end>` | **read** | Markdown 行范围（1-based，如 `1-120`） |
| `-h`, `--help` | 全部 | 打印帮助 |

终端在切面/UX 摘要前会输出 **`[uiscope] 汇总`**（与 Markdown `## 汇总`、JSON `stats` 一致）；切面文件列表仍受 `--facet-limit` 截断，全量见 `--out` 同名 `.json`、`--facet-limit 0` 或 `uiscope read`。

### 示例

```bash
# 消费方全量门禁（配置或 preset 中 onlyLibraryConsumers + import 源）
uiscope all --root app --fail-on-warn

# 仅样式，排除站点皮肤单文件
uiscope styles --style-exclude '**/assets/css/site-layout.css' --threshold 6

# UX 专项 + 完整报告（写入 .local，附带同名 .json）
uiscope ux --enhance-all --out .local/uiscope-ux-scan-report.md
uiscope ux --root app/components/exmarket --enhance-all --out .local/uiscope-ux-exmarket-report.md

# 切面：某业务目录
uiscope facets --root app/components/exmarket

# JSON 落盘
uiscope all --json > .local/uiscope-scan-report.json

# 维护报告
uiscope report --out .local/uiscope-maintenance-report.md

# 大报告：先统计条数，再按区段读取
uiscope read --file .local/uiscope-ux-scan-report.json
uiscope read --file .local/uiscope-ux-scan-report.json --section uxFindings --offset 0 --limit 40
uiscope read --file .local/uiscope-ux-scan-report.md --lines 1-80

# 设计库消费方：配置中 presets + libraryRoots，或 CLI 叠加 --preset
uiscope all --preset my-ui --framework vue --config .local/uiscope.config.ts

# 切面全量 Markdown + JSON
uiscope facets --facet-limit 0 --out .local/uiscope-facet-report.md
```

## 配置（可选，非默认路径）

**常规使用不需要配置文件。** 仅在需要持久化「站点封装标签 / 工作台期望 / 规则包」等业务规则时，才在应用仓添加 `uiscope.config.ts` 或 `--config` 指向 `.local/` 等路径。设计库扫描默认值应放在 `presets/<id>/` 而非应用仓。

示例（高级定制）`satisfies Partial<UiscopeConfig>`：

```ts
import type { UiscopeConfig } from '@uiscope/core';

export default {
  roots: ['app', 'src'],
  ignore: ['**/node_modules/**', '**/.nuxt/**'],
  frameworks: ['vue'],
  presets: ['my-ui'],
  presetModules: {
    'my-ui': '@acme/uiscope-preset-my-ui',
  },
  libraryImportSources: ['@acme/ui-vue'],
  libraryRoots: ['../../packages/my-ui/vue'],
  onlyLibraryConsumers: true,
  consumerWrapperTags: ['AppButton', 'AppEmpty'],
  defaultEnhancements: ['feedback-states'],
  enhancements: {
    actionTags: ['AppButton'],
    workbenchExpectations: [
      {
        pathIncludes: 'components/workbench',
        requireFacetKinds: ['filter-bar', 'list-region'],
        label: '工作台',
      },
    ],
  },
  thresholds: {
    style: {
      overrideRuleCount: 6,
      excludeGlobs: ['**/assets/css/site-layout.css'],
      warnOrphanOverrides: false,
    },
    facet: { templateWarnRate: 0.65 },
    tree: { maxLibraryNestDepth: 5 },
  },
} satisfies Partial<UiscopeConfig>;
```

| 字段 | 说明 |
| --- | --- |
| `roots` | 相对 cwd 的扫描根目录列表 |
| `ignore` | fast-glob 忽略模式 |
| `frameworks` | `vue` / `react`；默认两者 |
| `presets` | preset 短 id 或 npm 包名列表（见「组件库扩展」） |
| `presetModules` | 短 id → npm 包名；用于非 `@uiscope/preset-*` 命名的扩展包 |
| `libraryImportSources` | 判定「消费设计库」的 import 来源前缀 |
| `libraryRoots` | 库源码根；样式重载统计**不**把这些路径下的规则算进消费方告警；并用于发现组件 PascalCase 名 |
| `onlyLibraryConsumers` | 未设置时：**有** `libraryImportSources`/preset 导入源则收窄为消费方，**无**则扫全部视图（非侵入默认） |
| `consumerWrapperTags` | 站点封装标签名，在树与切面角色中与库组件一并识别 |
| `defaultEnhancements` | 除 core-ux 外，默认启用的可选增强 id |
| `enhancements` | `actionTags`、`feedbackTags`、`wrapperRoles`、`workbenchExpectations`、`rulePack` 等 |
| `overrideThreshold` | **已废弃**，请用 `thresholds.style.overrideRuleCount` |
| `thresholds` | 见下表；未写字段取包内默认值 |

### `thresholds` 默认值

| 分组 | 字段 | 默认 | 含义 |
| --- | --- | --- | --- |
| `style` | `overrideRuleCount` | `5` | 单一白名单类在消费方 CSS 中的规则条数上限 |
| `style` | `excludeGlobs` | `[]` | 不参与重载统计的样式文件 glob |
| `style` | `warnOrphanOverrides` | `true` | 无模板引用锚点却有重载时告警 |
| `facet` | `minSubtreeNodes` | `6` | 划为切面根的最小子树节点数 |
| `facet` | `minInteractiveControls` | `2` | 或：交互控件数下限 |
| `facet` | `minFacetComponents` | `4` | 或：库/角色组件数下限 |
| `facet` | `minRepeatedSiblings` | `3` | 同级结构签名重复次数（模板化） |
| `facet` | `classOverlapRatio` | `0.5` | 首尾子节点 class 关键词重叠下限 |
| `facet` | `templateWarnRate` | `0.65` | 模板化率达到该值且存在信号时告警 |
| `facet` | `multiFacetWarnCount` | `4` | 单文件切面数达到该值时告警 |
| `tree` | `maxLibraryNestDepth` | `5` | 库组件嵌套深度告警线 |

维护场景下另有预设常量：`LIB_STYLE_DEFAULT`、`LIB_STYLE_STRICT`、`CONSUMER_STYLE_WITH_SKIN`（见 `src/config/defaults.ts`）。

## 切面（Facet）扫描

**切面**：用户可浏览、可交互的 UI 面（单文件可含多个，例如筛选条 + 列表区 + 侧栏）。

### 识别维度

| 维度 | 说明 |
| --- | --- |
| 切面根 | 子树规模、交互控件密度、Filter/List 等库组件角色组合（阈值见上表） |
| `kind` | `filter-bar` `list-region` `grid-region` `form-region` `mixed-media` `action-cluster` `composite-chrome` `interactive-surface` |
| 布局线索 | 模板 `class` 中的 `grid` / `list` / `filter` / `card` 等（`library-ux-taxonomy`） |
| 模板化 | 同级 ≥3 结构签名一致；或首尾子节点签名 + class 重叠（`repeated-sibling` / `head-tail-mirror` / `similar-style-cluster`） |
| 库组件角色 | 组件名映射为 filter、form-control、list、container 等（可由 preset 扩展） |

### JSON / 终端输出字段

- 文件级：`facetCount`、`avgTemplatingRate`、`facets[]`
- 区域：`kind`、`layoutHints`、`stats`（`nodes`、`interactiveControls`、`roles`）、`templatingRate`、`templateSignals[]`
- 锚点：模板中的 `aria-label` / `role` / `alt`（若存在）
- 汇总：`stats.facetRegions`、`stats.vueFilesScanned`、`stats.reactFilesScanned`（启用 React 时）

终端与 Markdown 默认只展示**有限个含切面的文件**（每个文件内切面仍完整列出）。截断时会打印操作指引；全量落盘用 `uiscope facets --facet-limit 0 --out .local/…`。

实现与阈值源码：`src/scan/facet-analyze.ts`、`src/config/defaults.ts`。

### 局限

- 框架 **自动导入**的封装组件在树上可能显示为 `unknown`，切面部分依赖 **class 关键词**与 `consumerWrapperTags` / `wrapperRoles`。
- 静态 AST **不展开** `v-for` / 部分列表 JSX 模式，列表模板化可能偏保守。
- React 扫描为轻量 JSX 树 + 切面；样式溯源链仍以 Vue 模板锚点为主。

## 样式与组件树

- **白名单**：`src/manifest/library-style-whitelist.ts`（core 仅 generic class）；团队组件库 class 由 **preset** 在运行时注册。
- **组件名**：自 `libraryRoots` 下 `.vue` 文件名发现，不含业务语义。
- **树**：库组件节点尽力附带 SFC 顶部 HTML 注释（`libraryDoc`）；关键静态属性摘要写入节点 `attrs`。
- **溯源链**：由模板/样式引用锚点串联到消费方 CSS 规则（`styles` / `all` 终端展示前 5 条）。

## 包内目录（单包解耦）

| 路径 | 职责 |
| --- | --- |
| `src/` | 扫描内核、CLI、`enhance`、报告 |
| `src/adapters/vue` | Vue SFC 收集与组件树 |
| `src/adapters/react` | JSX/TSX 轻量树 |
| `presets/<id>/` | 设计库扩展；**未写进 `presets` 配置或 CLI `--preset` 则不加载** |
| `skills/uiscope-ux-optimize/` | Agent Skill（`SKILL.md` + `scripts/uiscope.mjs` 转发 CLI） |
| `.cursor-plugin/`、`.agents/plugins/`、`plugin.json` | 各 Agent 市场 / pi-package 清单（形态对齐 [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance)） |

对外仍只安装 **`@uiscope/core`**；程序化 API 可用 `import … from '@uiscope/core/vue'`。

## 组件库扩展（Preset）

加载顺序（见 `src/config/resolve-presets.ts`）：

1. `presetModules` 映射（路径或 npm 包名）
2. 包内 `presets/<id>/index.ts`
3. npm `@uiscope/preset-<id>`（外部分发时）

配置 `presets: ['<id>']` 或 `uiscope --preset <id>`，并按需设置 `libraryRoots` / `onlyLibraryConsumers`。

## CI

```yaml
- run: uiscope all --root app --fail-on-warn
```

可按需加 `--config`、`--preset`、`--framework vue` 等，与本地门禁命令保持一致。

## 程序化 API

```ts
import {
  runScan,
  loadScanConfig,
  applyPresets,
  createTerminalProgressReporter,
  getScanReportCountsFromFile,
  readScanReportSectionFromFile,
  readTextReportLines,
  sliceScanReportSection,
} from '@uiscope/core';
```

`runScan({ cwd, config, mode, enhance?, enhanceAll?, withStyles?, frameworks?, onProgress? })` 返回 `ScanResult`（含 `uxFindings`、`enhancementsRun`、`warnings`、`stats`）。`onProgress` 可挂 `createTerminalProgressReporter()`；大 JSON 侧车用 `getScanReportCounts` / `sliceScanReportSection` / `readScanReportSectionFromFile`，Markdown 用 `readTextReportLines`（流式行数统计用 `countTextReportLines`）。

## UX 扫描与 Agent 技能

- **core-ux**：随 `facets` / `all` / `ux` 自动执行，结果在 `uxFindings` 与 `warnings`（`severity: warn`）。
- **可选增强**：`--enhance` / `--enhance-all` 或配置 `defaultEnhancements`；实现见 `src/enhance/registry.ts`。
- **避免重复扫描**：用 `ux` 代替「先 facets 再 all」；样式仅在需要时加 `--with-styles` 或 `all`。
- Agent 诊断流程（**通用、库无关**）：`skills/uiscope-ux-optimize/SKILL.md`；执行体 `skills/uiscope-ux-optimize/scripts/uiscope.mjs`（npm `bin` 同名 `uiscope-ux-optimize`）。

## 维护与开发（包内）

| 脚本 | 作用 |
| --- | --- |
| `pnpm check` | 类型检查 + 单测（**非**扫描入口） |

对外扫描入口仅 **`uiscope`**；对外约定以本 README 与 `uiscope -h` 为准。