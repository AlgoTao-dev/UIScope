import { describe, expect, it } from 'vitest';
import { buildSkillsAddArgv, SKILLS_REPO_SLUG, SKILLS_SKILL_NAME } from '../cli/install-via-skills.js';

describe('install via skills', () => {
  it('builds default skills add argv', () => {
    expect(buildSkillsAddArgv({})).toEqual([
      'skills',
      'add',
      SKILLS_REPO_SLUG,
      '--skill',
      SKILLS_SKILL_NAME,
    ]);
  });

  it('maps global, agents, all, yes, passthrough', () => {
    expect(
      buildSkillsAddArgv({
        global: true,
        agents: ['cursor,codex'],
        yes: true,
        passthrough: ['--quiet'],
      }),
    ).toEqual([
      'skills',
      'add',
      SKILLS_REPO_SLUG,
      '--skill',
      SKILLS_SKILL_NAME,
      '-g',
      '-a',
      'cursor',
      '-a',
      'codex',
      '-y',
      '--quiet',
    ]);
  });

  it('omits -a when agent is auto', () => {
    expect(buildSkillsAddArgv({ agents: ['auto'] })).toEqual([
      'skills',
      'add',
      SKILLS_REPO_SLUG,
      '--skill',
      SKILLS_SKILL_NAME,
    ]);
  });

  it('uses agent * for --all', () => {
    expect(buildSkillsAddArgv({ allAgents: true })).toEqual([
      'skills',
      'add',
      SKILLS_REPO_SLUG,
      '--skill',
      SKILLS_SKILL_NAME,
      '--agent',
      '*',
    ]);
  });
});