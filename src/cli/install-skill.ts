import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { warnIfNewerOnRegistry } from './check-update.js';
import { cliTag } from './brand.js';
import { readPackageVersion } from './package-version.js';
import { planSkillUpdates, writeSkillInstallVersion } from './skill-install-stamp.js';
import {
  collectInstallDestinations,
  formatAgentTable,
  knownAgentIds,
  resolveInstallAgentIds,
} from './install-targets.js';

const REPO_SLUG = 'AlgoTao-dev/UIScope';
const SKILL_DIR = 'uiscope-ux-optimize';

export type InstallSkillOptions = {
  global?: boolean;
  dryRun?: boolean;
  agents?: string[];
  allAgents?: boolean;
  listAgents?: boolean;
  force?: boolean;
  checkUpdate?: boolean;
};

function packageRoot(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
}

function skillSourceDir(): string {
  return path.join(packageRoot(), 'skills', SKILL_DIR);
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

function writeSkillTo(dest: string, src: string): void {
  if (fs.existsSync(dest)) {
    for (const entry of fs.readdirSync(dest)) {
      fs.rmSync(path.join(dest, entry), { recursive: true, force: true });
    }
  }
  copyDir(src, dest);
}

export function printInstallHints(): void {
  console.log(`${cliTag('install')} Agent skill — https://github.com/${REPO_SLUG}`);
  console.log('');
  console.log('Multi-agent (built-in, same paths as npx skills):');
  console.log('  npx -y @algotao/uiscope install              # auto-detect agents in this project');
  console.log('  npx -y @algotao/uiscope install -g           # auto-detect in home directory');
  console.log('  npx -y @algotao/uiscope install -a cursor,codex,pi,claude-code');
  console.log('  npx -y @algotao/uiscope install --all        # every supported agent path (deduped)');
  console.log('  npx -y @algotao/uiscope install agents       # list agent ids and paths');
  console.log('  npx -y @algotao/uiscope install --force      # re-copy even if skill version matches');
  console.log('  npx -y @algotao/uiscope version --check      # compare CLI vs npm latest');
  console.log('');
  console.log('Ecosystem installers (Modern Web Guidance style):');
  console.log(`  npx skills add ${REPO_SLUG}`);
  console.log('  pi install npm:@algotao/uiscope');
  console.log(`  pi install git:github.com/${REPO_SLUG}`);
  console.log('');
  console.log('After install, run `uiscope` / `npx -y @algotao/uiscope …` on your app.');
  console.log(`Skill source: skills/${SKILL_DIR}/SKILL.md`);
}

export function printAgentTable(): void {
  console.log(formatAgentTable());
  console.log('');
  console.log(`Known ids (${knownAgentIds().length}): ${knownAgentIds().join(', ')}`);
}

export async function runInstallSkill(cwd: string, options: InstallSkillOptions): Promise<number> {
  if (options.listAgents) {
    printAgentTable();
    return 0;
  }

  const src = skillSourceDir();
  if (!fs.existsSync(path.join(src, 'SKILL.md'))) {
    console.error(`${cliTag('install')} skill source missing: ${src}`);
    console.error(`Run from the npm package, or: npx skills add ${REPO_SLUG}`);
    return 1;
  }

  let agentIds: string[];
  try {
    agentIds = resolveInstallAgentIds(options.agents, Boolean(options.allAgents), Boolean(options.global), cwd);
  } catch (e) {
    console.error(`${cliTag('install')} ${e instanceof Error ? e.message : String(e)}`);
    console.error(`${cliTag('install')} Run: npx -y @algotao/uiscope install agents`);
    return 1;
  }

  const destinations = collectInstallDestinations(agentIds, Boolean(options.global), cwd, SKILL_DIR);
  if (destinations.length === 0) {
    console.error(`${cliTag('install')} no install destinations resolved`);
    return 1;
  }

  const scope = options.global ? 'global' : 'project';
  const currentVersion = readPackageVersion();
  console.log(`${cliTag('install')} scope=${scope} agents=${agentIds.join(', ')} cli@${currentVersion}`);

  const destDirs = destinations.map((d) => d.destDir);
  const plans = planSkillUpdates(destDirs, Boolean(options.force));

  for (const { destDir, agentIds: destAgents } of destinations) {
    const plan = plans.find((p) => p.skillDestDir === destDir);
    if (options.dryRun) {
      const action = plan?.needsUpdate ? 'refresh' : 'skip (up to date)';
      console.log(`${cliTag('install')} dry-run: ${src} → ${destDir} (${destAgents.join(', ')}) ${action}`);
      continue;
    }
    if (plan && !plan.needsUpdate) {
      console.log(
        `${cliTag('install')} up to date → ${destDir} (skill ${plan.installedVersion}) [${destAgents.join(', ')}]`,
      );
      continue;
    }
    if (plan?.installedVersion) {
      console.log(`${cliTag('install')} update ${plan.installedVersion} → ${currentVersion} → ${destDir}`);
    }
    writeSkillTo(destDir, src);
    writeSkillInstallVersion(destDir, currentVersion);
    console.log(`${cliTag('install')} installed → ${destDir} [${destAgents.join(', ')}]`);
  }

  if (!options.dryRun) {
    console.log(`${cliTag('install')} scan: npx -y @algotao/uiscope ux --root <dir>`);
    if (options.checkUpdate !== false) {
      await warnIfNewerOnRegistry('install');
    }
  }
  return 0;
}

export function parseInstallArgs(argv: string[]): InstallSkillOptions {
  let global = false;
  let dryRun = false;
  let allAgents = false;
  let listAgents = false;
  let force = false;
  let checkUpdate = true;
  const agents: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--global' || arg === '-g') {
      global = true;
      continue;
    }
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }
    if (arg === '--all') {
      allAgents = true;
      continue;
    }
    if (arg === '--force' || arg === '-f') {
      force = true;
      continue;
    }
    if (arg === '--no-check-update') {
      checkUpdate = false;
      continue;
    }
    if (arg === 'agents' || arg === 'list-agents') {
      listAgents = true;
      continue;
    }
    if (arg === '--agent' || arg === '-a') {
      const next = argv[++i];
      if (next) agents.push(next);
      continue;
    }
    if (arg.startsWith('--agent=')) {
      agents.push(arg.slice('--agent='.length));
      continue;
    }
  }

  return {
    global,
    dryRun,
    agents: agents.length ? agents : undefined,
    allAgents,
    listAgents,
    force,
    checkUpdate,
  };
}