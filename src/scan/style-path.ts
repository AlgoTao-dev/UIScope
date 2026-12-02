/**
 * 样式文件路径排除（轻量 glob，无额外依赖）
 */
export function isStylePathExcluded(filePath: string, globs: string[]): boolean {
  if (!globs.length) return false;
  const norm = filePath.replace(/\\/g, '/').toLowerCase();
  for (const raw of globs) {
    const g = raw.replace(/\\/g, '/').toLowerCase();
    if (g.includes('*')) {
      const parts = g.split('**');
      if (parts.length === 2) {
        const [prefix, suffix] = parts;
        if (prefix && !norm.includes(prefix.replace(/^\//, ''))) continue;
        if (suffix && !norm.endsWith(suffix.replace(/^\//, ''))) continue;
        return true;
      }
      const re = new RegExp(
        `^${g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*')}$`,
      );
      if (re.test(norm)) return true;
    } else if (norm.endsWith(g) || norm.includes(`/${g}`) || norm.includes(g)) {
      return true;
    }
  }
  return false;
}