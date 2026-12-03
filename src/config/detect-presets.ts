import fs from 'node:fs';
import path from 'node:path';
import { listBuiltinPresetIds, resolvePreset } from './resolve-presets.js';

const ALGOTAO_PRESET_PKG_PREFIX = '@algotao/preset-';

export type PackageUiscopeMeta = {
  autoPreset?: boolean;
  presets?: string[];
};

function readPackageJson(cwd: string): Record<string, unknown> | null {
  const file = path.join(cwd, 'package.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function readPackageUiscopeMeta(cwd: string): PackageUiscopeMeta | undefined {
  const pkg = readPackageJson(cwd);
  const raw = pkg?.uiscope;
  if (!raw || typeof raw !== 'object') return undefined;
  return raw as PackageUiscopeMeta;
}

function collectDependencyNames(pkg: Record<string, unknown>): Set<string> {
  const names = new Set<string>();
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const) {
    const block = pkg[key];
    if (block && typeof block === 'object') {
      for (const name of Object.keys(block as Record<string, string>)) names.add(name);
    }
  }
  return names;
}

function detectPresetIdsFromAlgotaPackages(deps: Set<string>): string[] {
  const found: string[] = [];
  for (const name of deps) {
    if (name.startsWith(ALGOTAO_PRESET_PKG_PREFIX)) {
      const id = name.slice(ALGOTAO_PRESET_PKG_PREFIX.length);
      if (id) found.push(id);
    }
  }
  return found;
}

function depsMatchSignals(deps: Set<string>, signals: readonly string[] | undefined): boolean {
  if (!signals?.length) return false;
  return signals.some((p) => deps.has(p));
}

/**
 * 根据 package.json 依赖 + 各 preset 的 detectPackages 自动推断 preset id。
 */
export async function detectPresetsFromProject(cwd: string): Promise<string[]> {
  const pkg = readPackageJson(cwd);
  if (!pkg) return [];
  const deps = collectDependencyNames(pkg);
  const found = new Set<string>(detectPresetIdsFromAlgotaPackages(deps));

  for (const id of listBuiltinPresetIds()) {
    try {
      const preset = await resolvePreset(cwd, id);
      if (depsMatchSignals(deps, preset.detectPackages)) {
        found.add(preset.id);
      }
    } catch {
      /* 内置 preset 在当前环境不可加载时跳过 */
    }
  }

  return [...found].sort();
}

export type ResolveAutoPresetsInput = {
  cwd: string;
  existingPresets: readonly string[];
  cliPresets: readonly string[];
  noAutoPreset: boolean;
};

export type ResolveAutoPresetsResult = {
  presets: string[];
  autoApplied: string[];
  skippedReason?: string;
};

export async function resolveAutoPresets(input: ResolveAutoPresetsInput): Promise<ResolveAutoPresetsResult> {
  const manual = [...new Set([...input.existingPresets, ...input.cliPresets])];
  if (manual.length > 0) {
    return { presets: manual, autoApplied: [], skippedReason: 'explicit-or-config-presets' };
  }
  if (input.noAutoPreset) {
    return { presets: [], autoApplied: [], skippedReason: 'no-auto-preset' };
  }

  const meta = readPackageUiscopeMeta(input.cwd);
  if (meta?.autoPreset === false) {
    return { presets: meta.presets ?? [], autoApplied: [], skippedReason: 'package.json uiscope.autoPreset=false' };
  }

  const detected = await detectPresetsFromProject(input.cwd);
  const fromMeta = meta?.presets ?? [];
  const merged = [...new Set([...detected, ...fromMeta])];
  return {
    presets: merged,
    autoApplied: detected,
  };
}