import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { createTerminalProgressReporter, emitScanProgress } from '../scan/scan-progress.js';

describe('scan-progress', () => {
  it('emitScanProgress no-ops without handler', () => {
    expect(() =>
      emitScanProgress(undefined, { phase: 'vue', current: 1, total: 1 }),
    ).not.toThrow();
  });

  describe('terminal reporter (non-TTY stream)', () => {
    let chunks: string[];

    beforeEach(() => {
      chunks = [];
    });

    function reporter() {
      return createTerminalProgressReporter({
        stream: {
          write(s: string) {
            chunks.push(s);
            return true;
          },
          isTTY: false,
        } as NodeJS.WriteStream,
        nonTtyStep: 2,
        throttleMs: 0,
      });
    }

    it('logs first step, every nonTtyStep, and last', () => {
      const on = reporter();
      for (let i = 1; i <= 5; i++) {
        on({ phase: 'vue', current: i, total: 5, label: `f${i}.vue` });
      }
      on({ phase: 'done', current: 1, total: 1 });
      const joined = chunks.join('');
      expect(joined).toMatch(/解析 Vue 1\/5/);
      expect(joined).toMatch(/解析 Vue 2\/5/);
      expect(joined).toMatch(/解析 Vue 4\/5/);
      expect(joined).toMatch(/解析 Vue 5\/5/);
      expect(joined).toMatch(/完成/);
    });

    it('collect phase prints summary label', () => {
      const on = reporter();
      on({ phase: 'collect', current: 1, total: 1, label: '10 vue, 2 css' });
      expect(chunks.join('')).toContain('10 vue, 2 css');
    });
  });
});