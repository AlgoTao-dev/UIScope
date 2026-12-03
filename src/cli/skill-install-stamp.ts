import fs from 'node:fs';
import path from 'node:path';
import { readPackageVersion } from './package-version.js';

export const SKILL_VERSION_STAMP = '.uiscope-version';

export function readSkillInstallVersion(skillDestDir: string): string | undefined {
  const file = path.join(skillDestDir, SKILL_VERSION_STAMP);
  if (!fs.existsSync(file)) return undefined;
  return fs.readFileSync(file, 'utf8').trim() || undefined;
}

export function writeSkillInstallVersion(skillDestDir: string, version: string): void {
  fs.writeFileSync(path.join(skillDestDir, SKILL_VERSION_STAMP), `${version}\n`, 'utf8');
}

export type SkillUpdatePlan = {
  skillDestDir: string;
  installedVersion?: string;
  needsUpdate: boolean;
};

/** 对比已安装技能戳与当前 CLI 包版本，决定是否刷新副本 */
export function planSkillUpdates(destDirs: string[], force: boolean): SkillUpdatePlan[] {
  const current = readPackageVersion();
  return destDirs.map((skillDestDir) => {
    const installedVersion = readSkillInstallVersion(skillDestDir);
    const needsUpdate = force || !installedVersion || installedVersion !== current;
    return { skillDestDir, installedVersion, needsUpdate };
  });
}