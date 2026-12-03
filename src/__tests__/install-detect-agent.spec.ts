import { describe, expect, it } from 'vitest';
import { enrichSkillsSpawnEnv } from '../cli/install-detect-agent.js';

describe('install detect agent', () => {
  it('sets claude-code when Claude Code env is present', () => {
    const env = enrichSkillsSpawnEnv({ CLAUDE_CODE: '1' });
    expect(env.AI_AGENT).toBe('claude-code');
  });

  it('sets codex when Codex env is present', () => {
    const env = enrichSkillsSpawnEnv({ CODEX_THREAD_ID: 't1' });
    expect(env.AI_AGENT).toBe('codex');
  });

  it('does not override existing AI_AGENT', () => {
    const env = enrichSkillsSpawnEnv({ AI_AGENT: 'cursor', CLAUDE_CODE: '1' });
    expect(env.AI_AGENT).toBe('cursor');
  });
});