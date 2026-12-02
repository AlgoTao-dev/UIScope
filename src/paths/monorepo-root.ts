import fs from 'node:fs';
import path from 'node:path';

export function findMonorepoRoot(fromDir: string): string {
  let dir = path.resolve(fromDir);
  for (let depth = 0; depth < 12; depth++) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(fromDir);
}
