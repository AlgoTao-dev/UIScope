import path from 'node:path';
import fg from 'fast-glob';

function globPattern(root: string, tail: string): string {
  return `${path.resolve(root).replace(/\\/g, '/')}/${tail}`;
}

export async function collectReactFiles(roots: string[], ignore: string[]): Promise<string[]> {
  const patterns = roots.map((root) => globPattern(root, '**/*.{tsx,jsx}'));
  const files = await fg(patterns, {
    ignore: [...ignore, '**/*.vue'],
    absolute: true,
    onlyFiles: true,
    dot: false,
  });
  return [...new Set(files)].sort();
}