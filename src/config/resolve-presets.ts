import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJiti } from 'jiti';
import type { UiscopeConfig } from '../types.js';
import { mergeConfig } from './load-config.js';
import type { UiscopePreset } from './preset-types.js';
import { registerStyleWhitelist } from '../manifest/library-style-whitelist.js';
import { rebuildLibraryStyleClassManifest } from '../manifest/library-style-classes.js';
import { registerComponentRoles } from '../manifest/library-ux-taxonomy.js';
import { resolveAutoLibraryRoots } from './resolve-preset-library-roots.js';

const CORE_PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function listBuiltinPresetIds(): string[] {
  const presetsDir = path.join(CORE_PKG_ROOT, 'presets');
  if (!fs.existsSync(presetsDir)) return [];
  return fs
    .readdirSync(presetsDir, { withFileTypes: true })
    .filter(
      (d) =>
        d.isDirectory()
        && !d.name.startsWith('.')
        && fs.existsSync(path.join(presetsDir, d.name, 'index.ts')),
    )
    .map((d) => d.name)
    .sort();
}

function builtinPresetFile(presetId: string): string | undefined {
  const file = path.join(CORE_PKG_ROOT, 'presets', presetId, 'index.ts');
  return fs.existsSync(file) ? file : undefined;
}

function resolvePresetModuleSpec(
  presetId: string,
  presetModules?: Record<string, string>,
): string {
  if (presetModules?.[presetId]) return presetModules[presetId];
  const builtin = builtinPresetFile(presetId);
  if (builtin) return builtin;
  if (presetId.startsWith('@') || presetId.includes('/')) return presetId;
  return `@algotao/preset-${presetId}`;
}

function isFilesystemPresetSpec(spec: string): boolean {
  return (
    spec.startsWith('./')
    || spec.startsWith('../')
    || /^[A-Za-z]:[/\\]/.test(spec)
    || spec.startsWith('/')
  );
}

async function loadPresetModule(spec: string, consumerCwd: string): Promise<unknown> {
  const targets: string[] = [];
  if (path.isAbsolute(spec) || isFilesystemPresetSpec(spec)) {
    targets.push(path.isAbsolute(spec) ? spec : path.resolve(consumerCwd, spec));
  } else {
    targets.push(spec);
  }

  const jitiers = [createJiti(consumerCwd, { interopDefault: true }), createJiti(CORE_PKG_ROOT, { interopDefault: true })];
  let lastError: unknown;
  for (const target of targets) {
    for (const jiti of jitiers) {
      try {
        return await jiti.import(target);
      } catch (e) {
        lastError = e;
      }
    }
    if (!isFilesystemPresetSpec(spec)) {
      try {
        return await import(target);
      } catch (e) {
        lastError = e;
      }
    }
    if (isFilesystemPresetSpec(spec)) {
      try {
        const abs = path.resolve(consumerCwd, spec);
        return await import(pathToFileURL(abs).href);
      } catch (e) {
        lastError = e;
      }
    }
  }
  throw lastError;
}

export async function resolvePreset(
  cwd: string,
  presetId: string,
  presetModules?: Record<string, string>,
): Promise<UiscopePreset> {
  const spec = resolvePresetModuleSpec(presetId, presetModules);
  try {
    const mod = (await loadPresetModule(spec, cwd)) as { default?: UiscopePreset } | UiscopePreset;
    const preset =
      mod && typeof mod === 'object' && 'default' in mod && mod.default
        ? mod.default
        : (mod as UiscopePreset);
    if (!preset?.id) {
      throw new Error(`无效导出（需要 default 含 id）`);
    }
    return preset;
  } catch (cause) {
    const hint = presetId === spec ? spec : `${presetId} → ${spec}`;
    throw new Error(
      `[uiscope] 无法加载 preset（${hint}）。请安装对应 npm 包，或在 uiscope.config 中配置 presetModules 映射。${
        cause instanceof Error ? ` ${cause.message}` : ''
      }`,
    );
  }
}

export async function applyPresets(
  cwd: string,
  config: UiscopeConfig,
): Promise<UiscopeConfig> {
  const ids = config.presets ?? [];
  if (!ids.length) return config;

  let merged = { ...config };
  const extraSources: string[] = [];
  for (const id of ids) {
    const preset = await resolvePreset(cwd, id, config.presetModules);
    if (preset.libraryImportSources?.length) {
      extraSources.push(...preset.libraryImportSources);
    }
    if (preset.styleWhitelist?.length) {
      registerStyleWhitelist(preset.styleWhitelist);
    }
    if (preset.componentRoles) {
      registerComponentRoles(preset.componentRoles);
    }
    if (preset.configPatch) {
      merged = mergeConfig(merged, preset.configPatch);
    }
  }

  rebuildLibraryStyleClassManifest();

  let out = mergeConfig(merged, {
    libraryImportSources: [...new Set([...(merged.libraryImportSources ?? []), ...extraSources])],
  });

  if (!(out.libraryRoots?.length)) {
    const autoRoots = resolveAutoLibraryRoots(cwd, ids);
    if (autoRoots.length) {
      out = mergeConfig(out, { libraryRoots: autoRoots });
    }
  }

  return out;
}