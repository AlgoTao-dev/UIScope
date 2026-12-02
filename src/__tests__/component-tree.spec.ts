import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFileComponentTree } from '../scan/component-tree.js';
import type { UiscopeConfig } from '../types.js';

const config: UiscopeConfig = {
  roots: ['.'],
  ignore: [],
  libraryImportSources: ['@acme/ui'],
  libraryRoots: [],
  overrideThreshold: 3,
};

describe('buildFileComponentTree', () => {
  it('marks library imports and nests html inside', () => {
    const source = `
<script setup lang="ts">
import { Button, Empty } from '@acme/ui'
</script>
<template>
  <Empty title="x">
    <template #footer>
      <Button variant="text">Reset</Button>
      <div><span>hint</span></div>
    </template>
  </Empty>
</template>
`;
    const names = new Set(['Button', 'Empty']);
    const report = buildFileComponentTree('Demo.vue', source, config, names, '');
    expect(report?.usesLibrary).toBe(true);
    expect(report?.tree.children[0]?.kind).toBe('library');
    expect(report?.tree.children[0]?.name).toBe('Empty');
    const find = (nodes: typeof report.tree.children, name: string): typeof nodes[0] | undefined => {
      for (const n of nodes) {
        if (n.name === name && n.kind === 'library') return n;
        const hit = find(n.children, name);
        if (hit) return hit;
      }
      return undefined;
    };
    expect(find(report!.tree.children, 'Button')?.kind).toBe('library');
  });

  it('includes v-if branches in the component tree', () => {
    const source = `
<script setup lang="ts">
import { Button, Input } from '@acme/ui'
const show = true
</script>
<template>
  <div>
    <Input placeholder="q" />
    <Button v-if="show" type="button">Clear</Button>
  </div>
</template>
`;
    const names = new Set(['Button', 'Input']);
    const report = buildFileComponentTree('Filter.vue', source, config, names, '');
    const hasButton = ((): boolean => {
      const walk = (nodes: typeof report!.tree.children): boolean => {
        for (const n of nodes) {
          if (n.name === 'Button') return true;
          if (walk(n.children)) return true;
        }
        return false;
      };
      return walk(report!.tree.children);
    })();
    expect(hasButton).toBe(true);
  });
});