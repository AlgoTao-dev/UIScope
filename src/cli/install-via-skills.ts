import { spawnSync } from 'node:child_process';
import { cliTag } from './brand.js';
import { warnIfNewerOnRegistry } from './check-update.js';
import type { InstallSkillOptions } from './install-skill.js';
import { enrichSkillsSpawnEnv } from './install-detect-agent.js';
import { getSkillsRunner } from './skills-runner.js';

export const SKILLS_REPO_SLUG = 'AlgoTao-dev/UIScope';
export const SKILLS_SKILL_NAME = 'uiscope-ux-optimize';

export const SKILLS_MIN_NODE_MAJOR = 22;

export function canUseSkillsInstaller(): boolean {
  return Number(process.versions.node.split('.')[0]) >= SKILLS_MIN_NODE_MAJOR;
}

export function buildSkillsAddArgv(options: InstallSkillOptions): string[] {
  const argv = ['skills', 'add', SKILLS_REPO_SLUG, '--skill', SKILLS_SKILL_NAME];
  if (options.global) argv.push('-g');
  if (options.allAgents) {
    argv.push('--agent', '*');
  } else if (options.agents?.length) {
    const flat = options.agents.flatMap((a) => a.split(',').map((s) => s.trim()).filter(Boolean));
    const isAuto = flat.length === 0 || (flat.length === 1 && flat[0] === 'auto');
    if (!isAuto) {
      for (const id of flat) argv.push('-a', id);
    }
  }
  if (options.yes) argv.push('-y');
  if (options.passthrough?.length) argv.push(...options.passthrough);
  return argv;
}

export async function runInstallViaSkills(cwd: string, options: InstallSkillOptions): Promise<number> {
  if (!canUseSkillsInstaller()) {
    return -1;
  }

  const runner = getSkillsRunner(process.env, cwd);
  const installArgs = buildSkillsAddArgv(options);
  console.log(`${cliTag('install')} → ${runner.cmd} ${[...runner.prefixArgs, ...installArgs].join(' ')}`);

  const spawnEnv = enrichSkillsSpawnEnv(process.env);
  const result = spawnSync(runner.cmd, [...runner.prefixArgs, ...installArgs], {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: spawnEnv,
  });

  if (result.error) {
    console.error(`${cliTag('install')} skills failed:`, result.error.message);
    console.error(`${cliTag('install')} Fallback: npx -y @algotao/uiscope install --builtin`);
    return 1;
  }
  const code = result.status ?? 1;
  if (code === 0 && options.checkUpdate !== false) {
    await warnIfNewerOnRegistry('install');
  }
  return code;
}