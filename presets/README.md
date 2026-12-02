# Presets

Design-system extensions live here, isolated from `src/`. A preset loads only with CLI `--preset <id>` or config `presets: ['<id>']`.

Put import sources, whitelist, roles, and default thresholds in the preset’s `configPatch` so the app repo does not need a full `uiscope.config.ts` for library defaults.

| Directory | id | Notes |
| --- | --- | --- |
| `ocpui/` | `ocpui` | Builtin optional preset (Vue consumer narrowing, whitelist, auto `libraryRoots` when available) |

To add a library: copy a folder, implement `UiscopePreset` (`src/config/preset-types.ts`). Site wrappers and skin globs stay in CLI flags or optional app config—not in generic core.