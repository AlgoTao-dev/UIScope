import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Paths align with https://github.com/vercel-labs/skills/blob/main/docs/agents.md */
export type AgentSkillsLayout = {
  id: string;
  projectSkillsRoot: string;
  globalSkillsRoot: string;
};

export const AGENT_SKILL_LAYOUTS: AgentSkillsLayout[] = [
  { id: 'aider-desk', projectSkillsRoot: '.aider-desk/skills', globalSkillsRoot: '.aider-desk/skills' },
  { id: 'amp', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.config/agents/skills' },
  { id: 'replit', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.config/agents/skills' },
  { id: 'universal', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.config/agents/skills' },
  { id: 'antigravity', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.gemini/config/skills' },
  { id: 'antigravity-cli', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.gemini/config/skills' },
  { id: 'astrbot', projectSkillsRoot: 'data/skills', globalSkillsRoot: '.astrbot/data/skills' },
  { id: 'autohand-code', projectSkillsRoot: '.autohand/skills', globalSkillsRoot: '.autohand/skills' },
  { id: 'augment', projectSkillsRoot: '.augment/skills', globalSkillsRoot: '.augment/skills' },
  { id: 'bob', projectSkillsRoot: '.bob/skills', globalSkillsRoot: '.bob/skills' },
  { id: 'claude-code', projectSkillsRoot: '.claude/skills', globalSkillsRoot: '.claude/skills' },
  { id: 'openclaw', projectSkillsRoot: 'skills', globalSkillsRoot: '.openclaw/skills' },
  { id: 'cline', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'codex', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'dexto', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'fx', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'kimi-code-cli', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'loaf', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'pi', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'sarvam-code', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'warp', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'zed', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'codearts-agent', projectSkillsRoot: '.codeartsdoer/skills', globalSkillsRoot: '.codeartsdoer/skills' },
  { id: 'codebuddy', projectSkillsRoot: '.codebuddy/skills', globalSkillsRoot: '.codebuddy/skills' },
  { id: 'codemaker', projectSkillsRoot: '.codemaker/skills', globalSkillsRoot: '.codemaker/skills' },
  { id: 'codestudio', projectSkillsRoot: '.codestudio/skills', globalSkillsRoot: '.codestudio/skills' },
  { id: 'command-code', projectSkillsRoot: '.commandcode/skills', globalSkillsRoot: '.commandcode/skills' },
  { id: 'continue', projectSkillsRoot: '.continue/skills', globalSkillsRoot: '.continue/skills' },
  { id: 'cortex', projectSkillsRoot: '.cortex/skills', globalSkillsRoot: '.snowflake/cortex/skills' },
  { id: 'crush', projectSkillsRoot: '.crush/skills', globalSkillsRoot: '.config/crush/skills' },
  { id: 'cursor', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.cursor/skills' },
  { id: 'cursor-legacy', projectSkillsRoot: '.cursor/skills', globalSkillsRoot: '.cursor/skills' },
  { id: 'deepagents', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.deepagents/agent/skills' },
  { id: 'devin', projectSkillsRoot: '.devin/skills', globalSkillsRoot: '.config/devin/skills' },
  { id: 'droid', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.factory/skills' },
  { id: 'firebender', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.firebender/skills' },
  { id: 'forgecode', projectSkillsRoot: '.forge/skills', globalSkillsRoot: '.forge/skills' },
  { id: 'gemini-cli', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.gemini/skills' },
  { id: 'github-copilot', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.copilot/skills' },
  { id: 'goose', projectSkillsRoot: '.goose/skills', globalSkillsRoot: '.config/goose/skills' },
  { id: 'grok', projectSkillsRoot: '.grok/skills', globalSkillsRoot: '.grok/skills' },
  { id: 'hermes-agent', projectSkillsRoot: '.hermes/skills', globalSkillsRoot: '.hermes/skills' },
  { id: 'inference-sh', projectSkillsRoot: '.inferencesh/skills', globalSkillsRoot: '.inferencesh/skills' },
  { id: 'jazz', projectSkillsRoot: '.jazz/skills', globalSkillsRoot: '.jazz/skills' },
  { id: 'junie', projectSkillsRoot: '.junie/skills', globalSkillsRoot: '.junie/skills' },
  { id: 'iflow-cli', projectSkillsRoot: '.iflow/skills', globalSkillsRoot: '.iflow/skills' },
  { id: 'kilo', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.kilo/skills' },
  { id: 'kimchi', projectSkillsRoot: '.kimchi/skills', globalSkillsRoot: '.config/kimchi/harness/skills' },
  { id: 'kiro-cli', projectSkillsRoot: '.kiro/skills', globalSkillsRoot: '.kiro/skills' },
  { id: 'kode', projectSkillsRoot: '.kode/skills', globalSkillsRoot: '.kode/skills' },
  { id: 'lingma', projectSkillsRoot: '.lingma/skills', globalSkillsRoot: '.lingma/skills' },
  { id: 'mcpjam', projectSkillsRoot: '.mcpjam/skills', globalSkillsRoot: '.mcpjam/skills' },
  { id: 'minimax-code', projectSkillsRoot: '.minimax/skills', globalSkillsRoot: '.minimax/skills' },
  { id: 'mistral-vibe', projectSkillsRoot: '.vibe/skills', globalSkillsRoot: '.vibe/skills' },
  { id: 'moxby', projectSkillsRoot: '.moxby/skills', globalSkillsRoot: '.moxby/skills' },
  { id: 'mux', projectSkillsRoot: '.mux/skills', globalSkillsRoot: '.mux/skills' },
  { id: 'opencode', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.config/opencode/skills' },
  { id: 'openhands', projectSkillsRoot: '.openhands/skills', globalSkillsRoot: '.openhands/skills' },
  { id: 'ona', projectSkillsRoot: '.ona/skills', globalSkillsRoot: '.ona/skills' },
  { id: 'posit-assistant', projectSkillsRoot: '.posit/assistant/skills', globalSkillsRoot: '.posit/assistant/skills' },
  { id: 'qoder', projectSkillsRoot: '.qoder/skills', globalSkillsRoot: '.qoder/skills' },
  { id: 'qoder-cn', projectSkillsRoot: '.qoder/skills', globalSkillsRoot: '.qoder-cn/skills' },
  { id: 'qwen-code', projectSkillsRoot: '.qwen/skills', globalSkillsRoot: '.qwen/skills' },
  { id: 'reasonix', projectSkillsRoot: '.reasonix/skills', globalSkillsRoot: '.reasonix/skills' },
  { id: 'rovodev', projectSkillsRoot: '.rovodev/skills', globalSkillsRoot: '.rovodev/skills' },
  { id: 'roo', projectSkillsRoot: '.roo/skills', globalSkillsRoot: '.roo/skills' },
  { id: 'tabnine-cli', projectSkillsRoot: '.tabnine/agent/skills', globalSkillsRoot: '.tabnine/agent/skills' },
  { id: 'terramind', projectSkillsRoot: '.terramind/skills', globalSkillsRoot: '.terramind/skills' },
  { id: 'tinycloud', projectSkillsRoot: '.tinycloud/skills', globalSkillsRoot: '.tinycloud/skills' },
  { id: 'trae', projectSkillsRoot: '.trae/skills', globalSkillsRoot: '.trae/skills' },
  { id: 'trae-cn', projectSkillsRoot: '.trae/skills', globalSkillsRoot: '.trae-cn/skills' },
  { id: 'windsurf', projectSkillsRoot: '.windsurf/skills', globalSkillsRoot: '.codeium/windsurf/skills' },
  { id: 'zcode', projectSkillsRoot: '.zcode/skills', globalSkillsRoot: '.zcode/skills' },
  { id: 'zencoder', projectSkillsRoot: '.zencoder/skills', globalSkillsRoot: '.zencoder/skills' },
  { id: 'zenflow', projectSkillsRoot: '.zencoder/skills', globalSkillsRoot: '.zencoder/skills' },
  { id: 'neovate', projectSkillsRoot: '.neovate/skills', globalSkillsRoot: '.neovate/skills' },
  { id: 'pochi', projectSkillsRoot: '.pochi/skills', globalSkillsRoot: '.pochi/skills' },
  { id: 'promptscript', projectSkillsRoot: '.agents/skills', globalSkillsRoot: '.agents/skills' },
  { id: 'adal', projectSkillsRoot: '.adal/skills', globalSkillsRoot: '.adal/skills' },
];

const LAYOUT_BY_ID = new Map(AGENT_SKILL_LAYOUTS.map((a) => [a.id, a]));

/** User-facing aliases → canonical ids in {@link https://github.com/vercel-labs/skills/blob/main/docs/agents.md agents.md}. */
const AGENT_ID_ALIASES: Record<string, string> = {
  claude: 'claude-code',
  openai: 'codex',
  'openai-codex': 'codex',
};

const DEFAULT_AUTO_AGENTS = ['cursor', 'codex', 'pi', 'claude-code', 'github-copilot'] as const;

export function knownAgentIds(): string[] {
  return AGENT_SKILL_LAYOUTS.map((a) => a.id);
}

export function resolveAgentLayouts(agentIds: string[]): AgentSkillsLayout[] {
  const out: AgentSkillsLayout[] = [];
  for (const id of agentIds) {
    const layout = LAYOUT_BY_ID.get(id);
    if (!layout) throw new Error(`Unknown agent id: ${id}`);
    out.push(layout);
  }
  return out;
}

function markerExists(base: string, skillsRoot: string, global: boolean, agentId: string): boolean {
  if (!global && skillsRoot === 'skills' && agentId === 'openclaw') {
    return fs.existsSync(path.join(base, '.openclaw'));
  }
  const top = skillsRoot.split('/')[0]!;
  if (!top || top === '.' || top === skillsRoot) {
    return false;
  }
  return fs.existsSync(path.join(base, top));
}

function detectAgents(cwd: string, global: boolean): string[] {
  const home = os.homedir();
  const found = new Set<string>();
  for (const layout of AGENT_SKILL_LAYOUTS) {
    const rel = global ? layout.globalSkillsRoot : layout.projectSkillsRoot;
    const base = global ? home : cwd;
    if (markerExists(base, rel, global, layout.id)) found.add(layout.id);
  }
  if (found.size > 0) return [...found];
  return [...DEFAULT_AUTO_AGENTS];
}

export function resolveInstallAgentIds(input: string[] | undefined, all: boolean, global: boolean, cwd: string): string[] {
  if (all) return knownAgentIds();
  const tokens = input?.length ? input : ['auto'];
  if (tokens.length === 1 && tokens[0] === 'auto') return detectAgents(cwd, global);
  const flat = tokens.flatMap((t) =>
    t
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .map((id) => AGENT_ID_ALIASES[id] ?? id),
  );
  const unknown = flat.filter((id) => !LAYOUT_BY_ID.has(id));
  if (unknown.length) throw new Error(`Unknown agent id(s): ${unknown.join(', ')}`);
  return flat;
}

export type InstallDestination = {
  destDir: string;
  agentIds: string[];
};

export function collectInstallDestinations(
  agentIds: string[],
  global: boolean,
  cwd: string,
  skillDirName: string,
): InstallDestination[] {
  const home = os.homedir();
  const byDest = new Map<string, string[]>();
  for (const id of agentIds) {
    const layout = LAYOUT_BY_ID.get(id)!;
    const skillsRoot = global ? layout.globalSkillsRoot : layout.projectSkillsRoot;
    const base = global ? home : cwd;
    const destDir = path.join(base, skillsRoot, skillDirName);
    const list = byDest.get(destDir) ?? [];
    list.push(id);
    byDest.set(destDir, list);
  }
  if (!global && agentIds.includes('cursor') && !agentIds.includes('cursor-legacy')) {
    const legacy = path.join(cwd, '.cursor/skills', skillDirName);
    const agentsRoot = path.join(cwd, '.agents/skills', skillDirName);
    if (legacy !== agentsRoot && fs.existsSync(path.join(cwd, '.cursor'))) {
      const list = byDest.get(legacy) ?? [];
      if (!list.includes('cursor-legacy')) list.push('cursor-legacy');
      byDest.set(legacy, list);
    }
  }
  return [...byDest.entries()].map(([destDir, ids]) => ({ destDir, agentIds: ids }));
}

export function formatAgentTable(): string {
  const lines = ['Agent id | project skills root | global skills root', '--- | --- | ---'];
  for (const a of AGENT_SKILL_LAYOUTS) {
    lines.push(`${a.id} | ${a.projectSkillsRoot} | ${a.globalSkillsRoot}`);
  }
  return lines.join('\n');
}