import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cliTag } from './brand.js';

const REPO = 'https://github.com/AlgoTao-dev/uiscope';
const SKILL_DIR = 'uiscope-ux-optimize';

export type InstallSkillOptions = {
  global?: boolean;
  dryRun?: boolean;
};

function packageRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
}

function skillSourceDir(): string {
  return path.join(packageRoot(), 'skills', SKILL_DIR);
}

function defaultTargetDir(global: boolean, cwd: string): string {
  const base = global
    ? path.join(os.homedir(), '.cursor', 'skills')
    : path.join(cwd, '.cursor', 'skills');
  return path.join(base, SKILL_DIR);
}

function copyDir(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

export function printInstallHints(): void {
  console.log(`${cliTag('install')} Agent skill — ${REPO}`);
  console.log('');
  console.log('This package (recommended):');
  console.log('  npx -y @algotao/uiscope install           # .cursor/skills in current project');
  console.log('  npx -y @algotao/uiscope install --global  # ~/.cursor/skills');
  console.log('');
  console.log('Alternative registries:');
  console.log('  npx skills add AlgoTao-dev/uiscope');
  console.log(`  pi install git:github.com/AlgoTao-dev/uiscope`);
  console.log('');
  console.log('After install, agents use the skill to run `uiscope` / `npx -y @algotao/uiscope …` on your app.');
  console.log(`Skill source: skills/${SKILL_DIR}/SKILL.md`);
}

export function runInstallSkill(cwd: string, options: InstallSkillOptions): number {
  const src = skillSourceDir();
  if (!fs.existsSync(path.join(src, 'SKILL.md'))) {
    console.error(`${cliTag('install')} skill source missing: ${src}`);
    console.error('Run from the npm package, or: npx skills add AlgoTao-dev/uiscope');
    return 1;
  }

  const dest = defaultTargetDir(Boolean(options.global), cwd);
  if (options.dryRun) {
    console.log(`${cliTag('install')} dry-run: ${src} → ${dest}`);
    return 0;
  }

  if (fs.existsSync(dest)) {
    for (const entry of fs.readdirSync(dest)) {
      const p = path.join(dest, entry);
      fs.rmSync(p, { recursive: true, force: true });
    }
  }

  copyDir(src, dest);
  console.log(`${cliTag('install')} installed → ${dest}`);
  console.log(`${cliTag('install')} scan: npx -y @algotao/uiscope ux --root <dir>`);
  return 0;
}

export function parseInstallArgs(argv: string[]): InstallSkillOptions {
  let global = false;
  let dryRun = false;
  for (const arg of argv) {
    if (arg === '--global' || arg === '-g') global = true;
    if (arg === '--dry-run') dryRun = true;
  }
  return { global, dryRun };
}