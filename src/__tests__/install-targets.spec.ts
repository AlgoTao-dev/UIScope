import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectInstallDestinations } from '../cli/install-targets.js';

import { resolveInstallAgentIds } from '../cli/install-targets.js';

describe('install targets', () => {
  it('resolves claude alias to claude-code', () => {
    expect(resolveInstallAgentIds(['claude'], false, false, '/tmp')).toEqual(['claude-code']);
  });

  it('installs claude-code to .claude/skills', () => {
    const cwd = 'D:\\proj';
    const dests = collectInstallDestinations(['claude-code'], false, cwd, 'uiscope-ux-optimize');
    expect(dests.some((d) => d.destDir.endsWith('.claude\\skills\\uiscope-ux-optimize') || d.destDir.includes('.claude/skills'))).toBe(
      true,
    );
  });

  it('dedupes codex and pi to one .agents/skills destination', () => {
    const cwd = path.join('tmp', 'proj');
    const dests = collectInstallDestinations(['codex', 'pi', 'cursor'], false, cwd, 'uiscope-ux-optimize');
    const expectDest = path.join(cwd, '.agents/skills/uiscope-ux-optimize');
    const agentsRoot = dests.find((d) => path.normalize(d.destDir) === path.normalize(expectDest));
    expect(agentsRoot).toBeDefined();
    expect(agentsRoot!.agentIds).toEqual(expect.arrayContaining(['codex', 'pi', 'cursor']));
    const agentsSkillPaths = dests.filter((d) =>
      path.normalize(d.destDir).includes(path.normalize('.agents/skills')),
    );
    expect(agentsSkillPaths.length).toBe(1);
  });
});