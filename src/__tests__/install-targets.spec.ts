import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectInstallDestinations } from '../cli/install-targets.js';

describe('install targets', () => {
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