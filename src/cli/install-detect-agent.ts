/** Hint for Vercel `skills` CLI (`AI_AGENT`), aligned with common Claude Code / Codex env signals. */
const CLAUDE_KEYS = ['CLAUDECODE', 'CLAUDE_CODE', 'CLAUDE_CODE_CHILD_SESSION'] as const;
const CODEX_KEYS = ['CODEX_SANDBOX', 'CODEX_CI', 'CODEX_THREAD_ID', 'CODEX_SANDBOX_NETWORK_DISABLED'] as const;

function hasEnv(env: NodeJS.ProcessEnv, key: string): boolean {
  const v = env[key];
  return v !== undefined && v !== '' && v !== '0' && v !== 'false';
}

export function enrichSkillsSpawnEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const out = { ...env };
  if (out.AI_AGENT?.trim()) return out;
  if (CLAUDE_KEYS.some((k) => hasEnv(out, k))) {
    out.AI_AGENT = 'claude-code';
    return out;
  }
  if (CODEX_KEYS.some((k) => hasEnv(out, k))) {
    out.AI_AGENT = 'codex';
    return out;
  }
  return out;
}