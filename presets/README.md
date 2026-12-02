# Preset（组件库扩展）

与 `src/` 扫描内核隔离：每个子目录一个设计库 preset，仅在 CLI `--preset <id>`（或可选配置文件 `presets` 字段）时加载。

**应用仓不需要 `uiscope.config.ts`**：设计库相关的 import 源、白名单、角色、默认框架/收窄/阈值等应写在对应 preset 的 `configPatch` 中，一条 `--preset` 即可。

| 目录 | id | 说明 |
| --- | --- | --- |
| `ocpui/` | `ocpui` | 内置 preset：白名单、角色、`configPatch`（Vue-only、消费方收窄、库根自动推断；可选 `--preset ocpui`） |

新增库：复制目录结构，实现 `UiscopePreset`（见 `src/config/preset-types.ts`）。站点封装标签、皮肤路径、工作台期望等**业务定制**仍可用 CLI 旗标或应用仓可选配置覆盖 preset，不应写进通用 core。