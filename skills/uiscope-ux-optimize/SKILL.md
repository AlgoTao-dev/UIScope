---
name: uiscope-ux-optimize
description: >-
  Runs @algotao/uiscope UX + style/nest architecture audit, reads ScanResult and facet/tree
  signals, then implements an agreed architecture round (style override convergence, nesting
  splits, facet extraction) when the user authorizes execution without re-stating steps;
  otherwise presents grouped options via AskQuestion. Use for Vue/React UI layout, interaction,
  redundancy, styling, nesting, or structural review via uiscope.
---

# UIScope UX 诊断与优化

排版、交互效率、冗余与「流程遗漏」等目标中：**一部分可由静态扫描启发式提示，一部分依赖产品规则、设计规范与人工走查**。Agent 负责读工具输出、核对源码、向用户澄清，不把扫描结果当唯一真理。

下文表格、流程图与「信号→追问」是**已知透镜的示例**，不是穷举清单。未出现在文中的问题（动效、路由、权限、加载策略、业务状态机等）仍可能构成优化空间；**不得**因某行未列出或 `uxFindings` 为空即认定「无优化可做」。
允许创新性优化建议，为用户提供美丽的外观和优秀的用户体验，以及富有节奏的交互动效(不多余的)

## 安装本技能

在**应用仓库根目录**（多 Agent，路径对齐 [skills.sh / Vercel skills](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)）：

```bash
npx -y @algotao/uiscope install                    # auto：检测本机已配置的 Agent
npx -y @algotao/uiscope install -a cursor,codex,pi
npx -y @algotao/uiscope install -g                  # 用户级
npx -y @algotao/uiscope install agents              # 列出全部 agent id
```

亦可：`npx skills add AlgoTao-dev/UIScope`、`pi install npm:@algotao/uiscope`（同 [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance)）。

## CLI 与执行入口

扫描须通过 **`@algotao/uiscope` 发布的 CLI**；禁止臆造子命令或跳过可执行体。

在**应用根目录**（`cwd`）按优先级选用：

1. 已声明 `devDependency`：`uiscope <子命令> …`
2. 本地已装未上 PATH：`npx uiscope …`（或 `npm exec -- uiscope …`）
3. 未安装：`npx -y @algotao/uiscope <子命令> …`
4. 从本技能目录调用且整包在磁盘上：`node scripts/uiscope.mjs <子命令> …`（与 `uiscope` 等价，供 Agent Skill / pi-package 解析）

沙箱或需审批环境：**预先**申请可执行 `uiscope` 或 `npx -y @algotao/uiscope *`。

## 通用规则

0. **非侵入**：不要求业务仓库新增配置文件；优先 `uiscope … --config <外部路径>` 或一次性 CLI 参数；报告写入 `.local/` 或用户指定 `--out`，不改动业务源码。
1. **先扫描、后改动**：本轮范围内须有 `ScanResult` 或报告 JSON，再改视图/CSS。
2. **用户批准**：`optimization.selectable === true` 的项用 **AskQuestion** 勾选（含「暂不处理」）；**仅当用户明确授权「按清单/架构轮执行」时**可跳过逐项勾选，且清单须来自用户或仓库文档，不得默认套用某扩展组件库专有条目。
3. **方案来源**：用户本轮目标 + 读码 + 扫描结果共同推导；工具 finding 是子集，不是全集。以 `evidence` 核实工具项，**自发现议题**须写明依据（文件/行为/与参照差异）。
4. **扫描模式**：默认 `uiscope ux`；同一 `--root` 不重复跑 `all`，除非需要样式（`--with-styles` / `all`）。
5. **报告输出**：写入仓库 `.local/`（`uiscope ux --out` 或 `uiscope all --json`）；不写 `@algotao/uiscope` 包目录；**不**经 monorepo filter 或间接 npm 脚本调用。
6. **改后复扫**：同一 `--root` 再跑 `ux`（或本轮所用模式），核对 `ruleId` 与 severity。
7. **误报**：先读 `message`、`evidence` 与源码；再考虑 `uiscope.config.ts`、`presets` 或 `rulePack.disabledRules`。
8. **抛光护栏**（与规则 2 并行，抛光轮也适用）：遵守下文「抛光护栏」；**不因**「创新/观感」绕过壳层绘面契约（契约细节以**当前项目所用 UI 库文档**为准，非本技能内置）。

## 获取报告

```bash
cd <应用根目录>
uiscope ux --root <dir> --enhance-all --out <repo>/.local/<name>.md
uiscope all --config <path-to-style-audit.config.ts> --json > .local/uiscope-style-audit.json
```

`--out` 生成同名 `.json`。**跨文件对比**优先 JSON 或完整 Markdown；**单目录快览**可用终端摘要。参数与配置见 npm 包内 `README.md`、`uiscope -h`。

**组件库 preset（推荐由 CLI 自动处理，技能不写死库名）**

- 未指定 `--preset` 且未在 `uiscope.config.*` 里声明时，CLI **默认**扫描 `package.json` 依赖：命中各 preset 的 `detectPackages` 或 `@algotao/preset-<id>` 即启用，stderr 打印 `auto-preset: …`（内核不写死库名）。
- **库无关**全量扫描：`uiscope ux --root <dir> --no-auto-preset`（可与 `--no-config` 联用）。
- **显式覆盖**：`--preset <id>` 或配置文件 `presets`。
- **关闭自动**：`package.json` 内 `"uiscope": { "autoPreset": false }`。

Agent 优先执行带上述默认行为的 `npx -y @algotao/uiscope …`，勿在技能正文里硬编码单一组件库命令。

大报告勿整文件读入上下文：先 `uiscope read --file <.json>` 看条数，再 `--section uxFindings --offset <n> --limit <m>`；或对 `.md` 用 `--lines start-end`。程序化 API 见 README「程序化 API」。

---

## 扫描字段：能问什么、工具局限

阅读本表后仍须：**打开该 `--root` 内关键 SFC/TSX/composable/路由**，按用户目标做开放式走查；表中未列字段（如 `stats`、`importSources`、未触发规则的数据流）同样可能有用。

| 信息源 | 可追问的问题 | 判断时注意 |
| --- | --- | --- |
| 切面 `kind` + `layoutHints` | 筛选区、列表区、表单区还是壳层？单文件是否多区并存？ | 由库组件角色映射 + class 关键词推断；自动导入封装常为 `unknown`，需结合 class、`consumerWrapperTags` / `wrapperRoles` 配置理解。 |
| `stats.roles` / `interactiveControls` | 筛选/操作密度是否异常？ | `interactiveControls` 仅计 filter + form-control；不含分页、纯展示等。`ctrl=0` 可能是漏交互或识别失败。 |
| `templateSignals` + `templatingRate` | 是否重复块、宜拆分？ | 高模板化可进 facet `warnings`（`templateWarnRate`）。`v-for` 不展开时列表场景可能偏保守。 |
| facet 相关 `warnings` | 单文件切面是否过多、模板化是否过高？ | 多切面不一定是错误，但提示信息密度与拆分可能。 |
| 组件树 `tree` | 嵌套与关键**静态**属性？ | 仅静态绑定；动态 i18n/绑定常不在 `attrs` 中。 |
| `libraryDoc` / `fileDoc` | 库组件注释、文件头注释是否被忽略？ | `libraryDoc` 仅设计库组件节点；业务头注释需直接读源文件。 |
| `styleChains`、样式告警 | 重载散布、孤儿规则？ | 偏维护与一致性，不直接回答「控件该不该存在」。样式议题需 `ux --with-styles` 或 `all` 才有完整 `styleOverrides` / `styleChains`。 |
| 库嵌套深度告警 | 交互是否过深？ | 超过 `maxLibraryNestDepth`（或配置等价项）时提示；须结合树判断「语义必要」vs「可扁平包装」。 |
| `uxFindings` | 契约类启发式是否成立？ | `core-ux` 与可选增强；含 `duplicate-facet-kind`、`hollow-shell`、`list-templating`、`page-rollup` 等可带 `optimization.selectable`。 |
| 跨文件 `facetReports` + `trees` | 是否存在可抽取的**通用组件/布局 primitive**？ | 工具只见单文件；**目录级或模块级重复**须 Agent 读码、`--root` 对比、JSON 切片后归纳，再作为自发现项供选。 |

### 静态扫描盲区（壳层 / 绘面，须自发现）

下列问题**通常不会**进 `styleChains` / facet 告警，抛光或改 overlay 时须读码核对：

- **flush 式模态/抽屉**：库提供的反馈类壳层（Modal/Drawer 等）的内容区与槽内**首子节点**是否同时具整幅 `background` 或 `backdrop-filter`。
- **面色归属**：默认由**壳**绘面时，槽内根节点仅布局/分区；自定义玻璃/半透明由壳 **或** 显式「槽内自负绘面」约定（以库文档/API 名为准）二选一，不得双轨。
- **delegated surface**：若库支持「壳透明、内容由槽绘制」，槽内根是否自备描边/阴影，避免「无边无影」浮动块。
- **对称参照**：同场景若另有已收敛实现（命令面板、检索浮层等），对比 DOM 层级与绘面层数，勿只对单侧抛光。

---

## 判断顺序（先结构，后样式）

顺序可打乱；节点可增删。完成流程图**不等于**完成诊断。

```mermaid
flowchart TD
  A[划定范围 --root] --> B[读 facetReports：kind 组合]
  B --> C[任务闭环：输入/动作/结果/空错态]
  C --> D[uxFindings + 树：核实或否定]
  D --> E[可选：与参照模块 diff JSON]
  E --> F[warnings 与模板化]
  F --> G{样式/架构目标?}
  G -->|收敛 CSS| H[all 或 ux --with-styles]
  G -->|组件化/嵌套| I[facet + 树 + 跨文件读码]
  H --> J[归纳可选优化议题]
  I --> J
  J --> K[AskQuestion 用户勾选]
```

**范围与对标**  
在用户指定的参照路径下，用相同 `roots` 与模式各跑一次，对比切面种类、数量、`roles`、锚点差异；工具不给分数，给**差异事实**供你解释。

**任务闭环（启发式）**  
静态规则不能替代走查。读信号时自问：

- 筛选区：`roles.filter` 与 `interactiveControls`、树上是否有动作类节点；仅有输入无按钮时 ctrl 仍可能 ≥1，需看树。
- 列表区：数据组件或 list 线索与反馈态（含同目录拆分文件）是否在结构与行为上闭合；部分缺口工具未必告警。
- 表单区：多 form-control 时提交/确认是否在树或行为中存在。

**复杂度与排版**  
`facetCount` 高、facet warnings、`composite-chrome` 内多切面 → 是否拆文件、减壳层、弹层减负。

**重复与冗余**  
`repeated-sibling`、`head-tail-mirror`、并列同 kind 切面 → 是否组件化或减包装；对照树确认哪一层可合并。

**无障碍与文案**  
切面 `aria`、form-a11y / i18n-hints 仅为静态线索；无静态 label 不等于运行时无 a11y。

**样式**  
放在结构与人机闭环之后；重载/孤儿链指向 CSS 维护点，而非直接改交互结构。

---

## 扩展优化透镜（须用户批准）

下列为**建议方向**，不是默认改码清单。每条须有扫描或读码依据，经 **AskQuestion** 勾选后再实现；架构类项默认 **只建议、不自动重构**。

### 1. 减少 CSS 重载

| 信号 | 归纳方式 | 可向用户提供的选项示例 |
| --- | --- | --- |
| `styleOverrides` 超阈、`warnings` 样式类 | `all` / `ux --with-styles` 后读链路与阈值 | 收敛到 token/主题层；删除重复选择器；用库提供的变体/size 等 API 替代业务层叠类 |
| `styleChains` 孤儿锚点 | 对照模板是否仍引用该类 | 删无效规则；把样式下沉到设计库或单点全局皮肤文件（路径由项目约定） |
| 多文件同类重载 | JSON 切片 `styleOverrides` / 人工对比目录 | 抽共享样式模块，避免在业务视图文件继续复制 |

实施前确认：是否允许动全局 CSS、是否影响其他 `roots`。

### 2. 减少不必要嵌套

| 信号 | 归纳方式 | 可向用户提供的选项示例 |
| --- | --- | --- |
| 树深度告警、`hollow-shell` | 读 `tree`：空壳 div / 单子女包装 | 去掉无样式/无布局意义的包装层；用库布局/容器组件一次到位 |
| `composite-chrome` 内多层 unknown/html | 对照 `layoutHints` | 壳层合并为单一布局组件或页面 layout slot |
| 深层库组件套库组件 | 核对交互是否真需组合 | 扁平为 props/slot，或上提到页面级编排 |

### 3. 可合并为通用组件的切面

| 信号 | 归纳方式 | 可向用户提供的选项示例 |
| --- | --- | --- |
| 同文件 `duplicate-facet-kind`（`facet-hygiene`） | 读 `optimization` + 两切面锚点 | 合并为单一 FilterBar/ListShell 等封装（命名对齐项目惯例） |
| 高 `templatingRate`、`repeated-sibling`（`list-templating`） | `templateSignals.signature` | 抽列表项/卡片行组件；数据驱动单模板 |
| 多文件相似 `kind` + `layoutHints` + 树结构 | 跨文件读码、`uiscope read` 分页对比 | 提议 `shared/` 下通用切面组件（命名对齐邻近模块） |
| `page-rollup` 目录期望 | 与 workbench 参照 diff | 统一页面骨架（filter+list+empty 组合件） |

每项选项应写清：**候选组件名/落盘路径（提议）**、**覆盖哪些源文件**、**不合并时的理由（若用户跳过）**。

### 4. 设计与架构性问题

从 findings + 读码归纳**结构性**议题（非单点样式修补），例如：

- 同一业务域内职责重复（两个 FilterBar 语义、双空态、并列列表区）
- 壳层与内容耦合（浮层内塞进整页逻辑，难以复用与测试）
- 消费方绕过设计库契约大量原生标签 + 本地 class，长期维护成本高
- 模块边界不清（`--root` 外隐含依赖、composable 与 UI 缠绕）

**做法**：单独列为「架构 / 设计」类 AskQuestion 选项（可与 UX 契约项分组展示）；描述现象与风险，**不写死重构方案**；用户选中后再出分步实施计划（可能跨多 PR）。

---

## 信号 → 追问（非固定改法）

| 信号类型 | Agent 应追问什么 |
| --- | --- |
| 高模板化、重复 signature | 重复 UI 是否应抽组件/单数据源？ |
| 多切面、深嵌套 | 是否应分文件或扁平化壳层？ |
| unknown + layout hint | 识别是否需 preset/角色映射配置，还是业务 class 语义问题？ |
| roles/ctrl 与参照不一致 | 差异是故意还是遗漏？用户定的规格是什么？ |
| 样式超阈、孤儿链 | 是否收敛 token/皮肤，而非在业务层继续叠类？ |
| `duplicate-facet-kind` / 高模板化 | 是否抽通用切面组件？合并后 API（props/events）如何定？ |
| 深嵌套、hollow-shell | 扁平后是否仍满足布局/a11y？删的是哪一层？ |
| 跨文件重复结构 | 通用组件放哪一层（业务 shared vs 应用级）？谁拥有样式？ |
| 架构类自发现 | 用户愿否接受边界调整（拆模块、上移状态、统一壳层）？范围与风险？ |
| flush 浮层 + 玻璃/动效抛光 | 面色在壳还是在槽？有无内外双绘？**当前 UI 库**文档中的 flush /  delegated surface 是否匹配？ |

`optimization` 文案可辅助提问，**实施方案由用户批准后结合仓库惯例自行设计**。样式/组件化/架构类选项可**分组**呈现，避免与交互契约修补混为一谈。

---

## 抛光轮与架构轮

两类目标**勿混在同一 diff 里默认推进**；用户未说清时，先判断属于哪一轮，再选工作流。

| 轮次 | 典型用户意图 | 扫描前置 | 改码侧重 | 默认约束 |
| --- | --- | --- | --- | --- |
| **架构轮** | 重载收敛、嵌套拆分、样式契约、按用户给定清单执行 | `ux` + 样式审计（`all` / `--with-styles` 或项目 style-audit 配置） | token/皮肤单点、组件化、库 API 对齐 | 不大规模动效与观感抛光 |
| **抛光轮** | 观感、玻璃、节奏动效、空态气质 | 同上；并读**所用 UI 库**壳层注释与同场景参照源文件 | 微交互、入场节奏、单层壳上的动画 | 遵守「抛光护栏」；多 `--root` 时各消费方对称自检 |

### 抛光护栏

1. **flush 式反馈壳层**：默认壳绘面 → 槽内根**不**再叠整幅 `background` / `backdrop-filter`。槽内需要自定义面色时 → 使用库文档规定的 **delegated surface**（或等价 API），并由槽内根承担圆角内绘面及必要描边/阴影。
2. **禁止双绘**：同一视知觉「一块面板」上，壳层与槽内根不得各画一整层不透明/玻璃底。
3. **动效附着**：入场/缩放动画优先打在**已确定单色层**的节点上；避免「动画层 + 另加整底」叠加。
4. **库优先**：壳层契约以项目 UI 库反馈类组件文档为准；消费方不重复发明第二层壳。

---

## 架构轮授权与清单（项目本地化）

用户出现下列表述时，可**在用户已提供或仓库内已存在的架构清单/ADR/维护文档**前提下直接实施，仍须先跑扫描、改后复扫：

- 「执行 / 全部完成 / 按架构轮 / 样式嵌套优化」
- 或任务本身即「CSS 重载、嵌套、样式架构」且未要求「仅方案」

**本技能不内置任何具体组件名、CSS 文件名或应用路径。** Agent 应：

1. 向用户索取或读取仓库中的清单（如 `docs/*-architecture-round.md`、团队 runbook、或本轮对话中用户粘贴的步骤表）。
2. 将清单步骤与 `uxFindings`、`styleChains`、`warnings`、树深度告警逐条对齐。
3. 验收以清单中的可观测条件为准（告警下降、grep 边界、目视 overlay 单层壳等），而非技能内硬编码示例。

未命中授权或无可执行清单时：仍走 **AskQuestion**（含架构类默认只建议）。

## Agent 工作流

1. 扫描：`ux` 或 `all`（视是否需要样式）+ 可选 `--enhance all`；读 `.local` JSON（`read` 切片）。  
2. **补全**：读范围内源码与用户描述；列出**工具 findings + 自发现议题**（两类分开标注来源）。  
3. **分支**：若用户授权且存在**项目架构清单** → 按清单实施；若为**抛光轮** → 先对照「抛光护栏」与同场景参照，再 AskQuestion 或按用户授权范围改码；否则 AskQuestion（分组：交互契约 / CSS / 嵌套 / 组件抽取 / 架构 / 抛光），必含「暂不处理」。  
4. 写法对齐邻近模块与仓库约定；架构超 scope 只交付分步计划。  
5. 复扫：与本轮扫描方式一致；**涉及 overlay / 模态 / 命令面板类**时加轻量目视或 DevTools 确认单层壳（复扫不能替代）；交付命令、diff 摘要、残留 warnings。

## 约束

- 未扫描不得改 UI  
- 不得未经批准批量处理全部 suggest  
- 不得将技能内列举维度当作唯一检查项；不得以 findings 为空代替读码  
- 不在扫描工具包目录存放报告（用 `.local/` 或用户 `--out`）  
- 不得把某一 **preset / 扩展包** 的约定当作未配置仓库的默认事实  

## 与其它技能的分工

| 技能域 | 职责边界 |
| --- | --- |
| 界面质感 / 动效类技能 | 微交互、动效节奏、hover/enter；**不**决定 Modal/Drawer 等壳层面色归属 |
| UI 设计类技能 | 方向、层级、风格关键词；落地改码仍须经过本技能扫描与抛光护栏 |
| 本技能 | 结构、重载、嵌套、壳层契约；抛光轮在护栏内执行 |

## 技能副本维护

若仓库内存在**多份同名技能正文**（例如独立包副本与某 preset/扩展包副本），**`@algotao/uiscope` 内 `skills/uiscope-ux-optimize/` 须保持库无关的通用正文**；扩展库专用步骤、组件名与命令应写在对应 preset 包或应用仓文档中，勿反向写入通用副本。

## 参考

- `@algotao/uiscope` 包根 `README.md`  
- `@algotao/uiscope` → `src/enhance/registry.ts`  