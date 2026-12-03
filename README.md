# UIScope

**UIScope** statically analyzes **Vue 3** and **React** UI source and produces a **`ScanResult`** (JSON or Markdown): component trees, design-token style overrides with traces, screen **facets**, and UX contract findings.

Use it in **CI**, maintainer reports, and **coding-agent** workflows. Install the bundled skill with **`npx -y @algotao/uiscope install`** (see [Quick start](#quick-start)); package layout follows the [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance) pi-package pattern. Attach a design system with **`--preset <id>`**—the scanner core stays vendor-neutral.

[Quick start](#quick-start) · [Why](#why) · [What you get](#what-you-get) · [Key capabilities](#key-capabilities) · [Who it's for](#who-its-for) · [CLI](#cli-reference) · [API](#programmatic-api)

[![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![npm package](https://img.shields.io/npm/v/@algotao/uiscope?label=npm)](https://www.npmjs.com/package/@algotao/uiscope)

English | [简体中文](README.zh-CN.md) · [Repository](https://github.com/AlgoTao-dev/uiscope)

---

## Why

Front-end quality work often splits across tools that do not share one model of the UI:

| Signal | Typical source | Gap |
| --- | --- | --- |
| Syntax & imports | ESLint, TypeScript | Little about composition depth or design-system usage |
| Visual review | Screenshots, Storybook | Manual, hard to gate in CI |
| Styles | Design tokens in Figma | No automatic map from **token → overrides in repo** |
| UX structure | Product specs | Rarely checked against **actual component trees** |

Teams then answer architecture questions in ad-hoc ways: “How deep is our library nesting?” “Is this page three regions or one giant template?” “Are we overriding the same class in forty files?” UIScope **parses SFC, CSS, and JSX once** and emits comparable output for humans, pipelines, and agents—same command shape locally and in CI.

---

## What you get

| Output | What it answers |
| --- | --- |
| **Component tree** | Library vs site wrapper vs DOM; nesting depth and import sources |
| **Style overrides** | Whitelist class repetition in consumer CSS, with **trace chains** back to templates |
| **Facets** | Interactive regions (kinds like `filter-bar`, `list-region`), templating and layout hints |
| **UX findings** | **core-ux** contract rules plus optional enhancements (`--enhance`) |
| **`ScanResult`** | One JSON schema: `trees`, `facetReports`, `uxFindings`, `warnings`, `stats`, … |

Presets (see [presets/README.md](presets/README.md)) supply library import prefixes, style whitelists, and component **roles** when you scan a specific design system.

---

## Key capabilities

| Capability | Description |
| --- | --- |
| **Vue + React in one run** | Adapters under `@algotao/uiscope/vue` and `/react`; default scans both under `--root` |
| **Modes for speed vs depth** | `ux` for fast facet + rules; `all` for tree, styles, facets, and core-ux |
| **CI-friendly exit codes** | `--fail-on-warn` → exit `1` when warnings exist |
| **Agent-sized reports** | `--json`, `--out` (+ sidecar `.json`); `read` for counts and section slices |
| **Presets, not hard-coded vendors** | `--preset <id>` loads `presets/<id>/` or an npm preset package |
| **Skill + CLI** | `uiscope` bin and `uiscope-ux-optimize` for skill runners |

---

## Who it's for

| Audience | Use |
| --- | --- |
| **Design-system teams** | Track consumer overrides and deep library nesting before refactors |
| **Product / platform engineers** | Gate merges on facet and UX contract warnings |
| **Maintainers** | `report` and Markdown outputs for whitelist and scenario comparisons |
| **Agent workflows** | Feed `ScanResult` or sliced sections into review and refactor skills |

---

## Quick start

**Requirements:** Node.js `>= 18`, npm 7+. Scans `.vue`, `.tsx`, `.jsx`, and related styles under `--root`.

### Coding agents (recommended)

From your **application repo** root:

```bash
npx -y @algotao/uiscope install
```

Same as [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance): on **Node.js 22+** (recommended), **`skills add`** provides interactive scope and agent selection. The package supports **Node ≥ 18**; below 22, `install` **falls back to builtin copy** (use `-a` / `-g` / `--all`).

```bash
npx -y @algotao/uiscope install
npx -y @algotao/uiscope install -g -a cursor -y
npx -y @algotao/uiscope install --builtin -a cursor
```

Or: `npx skills add AlgoTao-dev/UIScope --skill uiscope-ux-optimize`, `pi install npm:@algotao/uiscope`.

**Claude Code** (skills under `.claude/skills/`; npm package ships `.claude-plugin/`):

```text
/plugin marketplace add AlgoTao-dev/UIScope
/plugin install uiscope-ux-optimize@algotao-dev
```

Or `npx -y @algotao/uiscope install -a claude-code` (alias `claude`).

**OpenAI Codex** (skills under `.agents/skills/`; ships `.codex-plugin/`):

```text
codex plugin marketplace add AlgoTao-dev/UIScope
codex plugin add uiscope-ux-optimize@algotao-dev
```

List options: `npx -y @algotao/uiscope install --help`.

### Scan without adding a devDependency

```bash
npx -y @algotao/uiscope ux --root src --json
```

### CLI as a project devDependency

```bash
npm install --save-dev @algotao/uiscope
uiscope all --root app --fail-on-warn
```

| Goal | Command |
| --- | --- |
| Fast UX + facets | `uiscope ux --root <dir>` |
| Full gate | `uiscope all --root <dir> --fail-on-warn` |
| Design-system defaults | `uiscope all --preset <id> --root <dir>` |
| CLI flags only | append `--no-config` |

Example fragment from `--json` (shape only):

```json
{
  "stats": {
    "vueFilesScanned": 24,
    "reactFilesScanned": 6,
    "facetRegions": 11,
    "warnings": 2
  }
}
```

### CI

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: '20'
- run: npm ci
- run: npx uiscope all --root app --fail-on-warn
```

---

## CLI reference

```bash
uiscope [subcommand] [options]
uiscope -h
```

After install use `uiscope …`; otherwise `npx -y @algotao/uiscope …` with the same arguments.

### Subcommands

| Subcommand | Description |
| --- | --- |
| `install` | Default `skills add` wizard; `--builtin` copy; `-a` / `-g` / `-y` / `agents` |
| `tree` | Component nesting (library / wrapper / HTML) |
| `styles` | Whitelist class override counts and trace chains |
| `facets` | Facets + **core-ux** contract checks |
| `ux` | Facets + UX rules; **styles off by default** |
| `all` | tree + styles + facets + core-ux (**default**) |
| `report` | Maintenance Markdown (multi-scenario) |
| `read` | Slice saved `.json` / `.md` reports |

### Common options

| Option | Notes |
| --- | --- |
| `--root <dir>` | Scan root (repeatable), relative to `cwd` |
| `--fail-on-warn` | Exit `1` when warnings exist (CI) |
| `--preset <id\|@pkg>` | Builtin `presets/<id>/` or npm preset (repeatable) |
| `--no-config` | Do not auto-load discovered config files |
| `--config <file>` | Explicit config path |
| `--framework vue\|react` | Repeatable; default both |
| `--json` | Full `ScanResult` on stdout |
| `--all-files` | Ignore library-consumer narrowing |
| `--enhance <id>` / `--enhance-all` | Optional UX enhancements |
| `--with-styles` | Include styles in `ux` mode |
| `--out <file>` | Write Markdown (+ sidecar `.json` for `ux` / `facets`) |
| `--facet-limit <n>` | Terminal facet file list cap (`0` = all) |
| `--quiet`, `-q` | No progress on stderr |

Full flag list: `uiscope -h`. Legacy alias `--include-non-ocp` equals `--all-files`.

### Examples

```bash
uiscope all --root app --fail-on-warn
uiscope styles --style-exclude '**/assets/css/site-layout.css' --threshold 6
uiscope ux --enhance-all --out .local/uiscope-ux-report.md
uiscope read --file .local/uiscope-ux-report.json --section uxFindings --offset 0 --limit 40
```

### Optional config

```ts
import type { UiscopeConfig } from '@algotao/uiscope';

export default {
  roots: ['app', 'src'],
  frameworks: ['vue'],
  presets: ['my-ui'],
  libraryImportSources: ['@acme/ui-vue'],
  onlyLibraryConsumers: true,
  consumerWrapperTags: ['AppButton'],
  thresholds: {
    style: { overrideRuleCount: 6 },
    tree: { maxLibraryNestDepth: 5 },
  },
} satisfies Partial<UiscopeConfig>;
```

Preset load order: `presetModules` → `presets/<id>/` in package → npm `@algotao/preset-<id>`.

**Limits:** Auto-imported tags may show as `unknown`; `v-for` / some list JSX are partial; style traces favor Vue template anchors.

---

## Programmatic API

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
} from '@algotao/uiscope';
```

`runScan({ cwd, config, mode, … })` returns `ScanResult`.

---

## Agent skill

Install: `npx -y @algotao/uiscope install`. Skill definition: [skills/uiscope-ux-optimize/SKILL.md](skills/uiscope-ux-optimize/SKILL.md); runners may call bin `uiscope-ux-optimize`. Plugin metadata: `plugin.json`, `.cursor-plugin/`, `.agents/plugins/` (same pattern as [Modern Web Guidance](https://github.com/googlechrome/modern-web-guidance)).

---

## Package layout

| Path | Role |
| --- | --- |
| `src/` | Core, CLI, enhancements, reports |
| `src/adapters/vue` · `react` | Framework adapters |
| `presets/<id>/` | Optional design-system presets |
| `skills/` | Agent skill bundle |

Exports: `@algotao/uiscope`, `@algotao/uiscope/vue`, `@algotao/uiscope/react`.

## Development

```bash
npm run check
```

Contract: this document and `uiscope -h`.