import path from 'node:path';
import fg from 'fast-glob';

function globPattern(root: string, tail: string): string {
  return `${path.resolve(root).replace(/\\/g, '/')}/${tail}`;
}

export async function collectVueFiles(roots: string[], ignore: string[]): Promise<string[]> {
  const patterns = roots.map((root) => globPattern(root, '**/*.vue'));
  const files = await fg(patterns, {
    ignore,
    absolute: true,
    onlyFiles: true,
    dot: false,
  });
  return [...new Set(files)].sort();
}

export async function collectStyleFiles(roots: string[], ignore: string[]): Promise<string[]> {
  const patterns = roots.map((root) => globPattern(root, '**/*.{css,scss,less}'));
  const files = await fg(patterns, {
    ignore,
    absolute: true,
    onlyFiles: true,
    dot: false,
  });
  return [...new Set(files)].sort();
}

export function isUnderLibraryRoots(file: string, libraryRoots: string[]): boolean {
  const norm = path.normalize(file);
  return libraryRoots.some((root) => {
    const base = path.normalize(root);
    return norm === base || norm.startsWith(`${base}${path.sep}`);
  });
}