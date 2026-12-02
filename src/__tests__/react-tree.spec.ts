import { describe, expect, it } from 'vitest';
import { buildReactComponentTree, reactFileUsesLibrary } from '../adapters/react/index.js';
import type { UiscopeConfig } from '../types.js';

const config: UiscopeConfig = {
  roots: ['.'],
  ignore: [],
  libraryImportSources: ['@acme/ui'],
  libraryRoots: [],
};

describe('react component tree', () => {
  it('parses JSX component tree', () => {
    const source = `
import { Button } from '@acme/ui';
export function Page() {
  return (
    <div className="wrap">
      <Button>Go</Button>
    </div>
  );
}
`;
    expect(reactFileUsesLibrary(source, config, new Set(['Button']))).toBe(true);
    const report = buildReactComponentTree('Page.tsx', source, config, new Set(['Button']));
    expect(report.usesLibrary).toBe(true);
    expect(report.tree.children.some((c) => c.kind === 'html' && c.name === 'div')).toBe(true);
  });
});