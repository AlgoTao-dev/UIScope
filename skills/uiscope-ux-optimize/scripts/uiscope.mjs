#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

function resolvePackageRoot() {
  const require = createRequire(import.meta.url);
  try {
    return path.dirname(require.resolve('@uiscope/core/package.json'));
  } catch {
    const fromSkillLayout = path.resolve(scriptDir, '../../..');
    if (fs.existsSync(path.join(fromSkillLayout, 'bin/uiscope.js'))) {
      return fromSkillLayout;
    }
    throw new Error(
      [
        '未找到 @uiscope/core CLI。',
        '请在该应用仓安装：npm install -D @uiscope/core，然后使用 `uiscope`；',
        '或一次性：npx -y @uiscope/core <子命令> …。',
      ].join(' '),
    );
  }
}

const cli = path.join(resolvePackageRoot(), 'bin/uiscope.js');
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