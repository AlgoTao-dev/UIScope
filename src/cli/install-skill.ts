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
import {
  canUseSkillsInstaller,
  runInstallViaSkills,
  SKILLS_REPO_SLUG,
  SKILLS_MIN_NODE_MAJOR,
} from './install-via-skills.js';

const REPO_SLUG = SKILLS_REPO_SLUG;
const SKILL_DIR = 'uiscope-ux-optimize';

export type InstallSkillOptions = {
  global?: boolean;
  dryRun?: boolean;
  agents?: string[];
  allAgents?: boolean;
  listAgents?: boolean;
  force?: boolean;
  checkUpdate?: boolean;
  /** Copy from package tree (stamp / --force); default install uses Vercel `skills add`. */
  builtin?: boolean;
  yes?: boolean;
  passthrough?: string[];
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
  console.log('Default (interactive, like Modern Web Guidance → Vercel skills):');
  console.log('  npx -y @algotao/uiscope install              # skills add + pick agents / scope');
  console.log('  npx -y @algotao/uiscope install -g -a cursor');
  console.log('  npx -y @algotao/uiscope install -y             # non-interactive');
  console.log('');
  console.log('Builtin copy (stamp, --force, agents table, dry-run):');
  console.log('  npx -y @algotao/uiscope install --builtin');
  console.log('  npx -y @algotao/uiscope install --builtin --all');
  console.log('  npx -y @algotao/uiscope install agents       # list paths (builtin)');
  console.log('  npx -y @algotao/uiscope version --check');
  console.log('');
  console.log('Claude Code / OpenAI Codex (marketplace, same repo layout as MWG):');
  console.log(`  /plugin marketplace add ${REPO_SLUG}`);
  console.log('  /plugin install uiscope-ux-optimize@algotao-dev');
  console.log(`  codex plugin marketplace add ${REPO_SLUG}`);
  console.log('  codex plugin add uiscope-ux-optimize@algotao-dev');
  console.log('');
  console.log('Also:');
  console.log(`  npx skills add ${REPO_SLUG} --skill ${SKILL_DIR} -a claude-code -a codex`);
  console.log('  pi install npm:@algotao/uiscope');
  console.log('');
  console.log('After install, run `uiscope` / `npx -y @algotao/uiscope …` on your app.');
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

  const useBuiltin = Boolean(options.builtin || options.dryRun || options.force);
  if (!useBuiltin) {
    if (!canUseSkillsInstaller()) {
      console.log(
        `${cliTag('install')} Tip: Node.js ${SKILLS_MIN_NODE_MAJOR}+ is recommended for interactive \`skills add\` (agent & scope picker). Continuing with builtin copy.`,
      );
      return runInstallSkillBuiltin(cwd, options);
    }
    return runInstallViaSkills(cwd, options);
  }

  return runInstallSkillBuiltin(cwd, options);
}

async function runInstallSkillBuiltin(cwd: string, options: InstallSkillOptions): Promise<number> {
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

const INSTALL_KNOWN = new Set([
  '--global',
  '-g',
  '--dry-run',
  '--all',
  '--force',
  '-f',
  '--no-check-update',
  '--builtin',
  '-y',
  '--yes',
  '--agent',
  '-a',
  'agents',
  'list-agents',
]);

export function parseInstallArgs(argv: string[]): InstallSkillOptions {
  let global = false;
  let dryRun = false;
  let allAgents = false;
  let listAgents = false;
  let force = false;
  let checkUpdate = true;
  let builtin = false;
  let yes = false;
  const agents: string[] = [];
  const passthrough: string[] = [];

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
    if (arg === '--builtin') {
      builtin = true;
      continue;
    }
    if (arg === '-y' || arg === '--yes') {
      yes = true;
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
    if (INSTALL_KNOWN.has(arg)) continue;
    passthrough.push(arg);
  }

  return {
    global,
    dryRun,
    agents: agents.length ? agents : undefined,
    allAgents,
    listAgents,
    force,
    checkUpdate,
    builtin,
    yes,
    passthrough: passthrough.length ? passthrough : undefined,
  };
}