#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

function resolveCliPath() {
  const require = createRequire(import.meta.url);
  try {
    return require.resolve('@algotao/uiscope/bin/uiscope.js');
  } catch {
    const fromPkgSkill = path.resolve(scriptDir, '../../../..');
    const nested = path.join(fromPkgSkill, 'bin/uiscope.js');
    if (fs.existsSync(nested)) return nested;
    const fromSkillLayout = path.resolve(scriptDir, '../../..');
    if (fs.existsSync(path.join(fromSkillLayout, 'bin/uiscope.js'))) {
      return path.join(fromSkillLayout, 'bin/uiscope.js');
    }
    throw new Error(
      [
        '未找到 @algotao/uiscope CLI。',
        '请在该应用仓安装：npm install -D @algotao/uiscope，然后使用 `uiscope`；',
        '或一次性：npx -y @algotao/uiscope <子命令> …。',
      ].join(' '),
    );
  }
}

const cli = resolveCliPath();
const child = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: process.cwd(),
  env: process.env,
});

if (child.error) {
  console.error(child.error.message);
  process.exit(1);
}
process.exit(child.status ?? (child.signal ? 1 : 0));