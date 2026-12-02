import path from 'node:path';

export type ScanPhase = 'collect' | 'vue' | 'facets' | 'ux-enhance' | 'styles' | 'done';

export interface ScanProgressEvent {
  phase: ScanPhase;
  current: number;
  total: number;
  /** 当前文件或阶段摘要 */
  label?: string;
}

export type ScanProgressHandler = (event: ScanProgressEvent) => void;

const PHASE_LABEL: Record<ScanPhase, string> = {
  collect: '发现源文件',
  vue: '解析 Vue',
  facets: '切面分析',
  'ux-enhance': 'UX 规则',
  styles: '样式扫描',
  done: '完成',
};

export function emitScanProgress(
  handler: ScanProgressHandler | undefined,
  event: ScanProgressEvent,
): void {
  handler?.(event);
}

export interface TerminalProgressOptions {
  /** 默认 stderr */
  stream?: NodeJS.WritableStream;
  /** 最小刷新间隔 ms，默认 80 */
  throttleMs?: number;
  /** 非 TTY 时每隔多少步输出一行，默认 25 */
  nonTtyStep?: number;
}

export function createTerminalProgressReporter(
  options: TerminalProgressOptions = {},
): ScanProgressHandler {
  const stream = options.stream ?? process.stderr;
  const throttleMs = options.throttleMs ?? 80;
  const nonTtyStep = options.nonTtyStep ?? 25;
  const isTty = Boolean((stream as NodeJS.WriteStream).isTTY);
  let lastWrite = 0;
  let lastLine = '';

  return (event) => {
    if (event.phase === 'done') {
      if (isTty && lastLine) {
        stream.write('\r\x1b[K');
      }
      stream.write(`[uiscope] ${PHASE_LABEL.done}\n`);
      return;
    }

    const phaseName = PHASE_LABEL[event.phase] ?? event.phase;
    const total = event.total > 0 ? event.total : 1;
    const pct = Math.min(100, Math.round((event.current / total) * 100));
    const file = event.label ? ` ${basenameLabel(event.label)}` : '';
    const line = `[uiscope] ${phaseName} ${event.current}/${event.total} (${pct}%)${file}`;

    const now = Date.now();
    const isLast = event.current >= event.total;

    if (!isTty) {
      const shouldLog =
        isLast
        || event.current === 1
        || event.current % nonTtyStep === 0;
      if (shouldLog) stream.write(`${line}\n`);
      return;
    }

    if (!isLast && now - lastWrite < throttleMs) return;
    lastWrite = now;
    lastLine = line;
    stream.write(`\r\x1b[K${line}`);
    if (isLast) stream.write('\n');
  };
}

function basenameLabel(label: string): string {
  const trimmed = label.trim();
  if (trimmed.includes(' vue')) return trimmed;
  return path.basename(trimmed);
}