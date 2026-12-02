import type { StyleOverrideHit } from '../types.js';

export function formatStyleHits(hits: StyleOverrideHit[], threshold: number): string {
  const over = hits.filter((h) => h.count > threshold);
  if (!over.length) {
    return `[uiscope] 未发现超过阈值 ${threshold} 的 设计库样式重载`;
  }
  const lines: string[] = ['[uiscope] 设计库样式重载摘要（超过阈值）:'];
  for (const hit of over) {
    lines.push(`  .${hit.className} — ${hit.count} 处`);
    for (const occ of hit.occurrences.slice(0, 8)) {
      const line = occ.line != null ? `:${occ.line}` : '';
      lines.push(`    - ${occ.file}${line}  ${occ.selector}`);
    }
    if (hit.occurrences.length > 8) {
      lines.push(`    … 另有 ${hit.occurrences.length - 8} 处`);
    }
  }
  return lines.join('\n');
}