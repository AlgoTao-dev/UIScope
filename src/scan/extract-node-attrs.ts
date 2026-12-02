import { type AttributeNode, type ElementNode, NodeTypes } from '@vue/compiler-dom';

const ATTR_KEYS = new Set([
  'name',
  'alt',
  'id',
  'role',
  'title',
  'type',
  'href',
  'src',
  'placeholder',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-hidden',
  'for',
  'value',
  'label',
  'variant',
  'size',
  'disabled',
  'custom-class',
  'customClass',
  'class',
]);

export function extractNodeAttrs(node: ElementNode): Record<string, string> {
  const out: Record<string, string> = {};
  for (const prop of node.props) {
    if (prop.type === NodeTypes.ATTRIBUTE) {
      const attr = prop as AttributeNode;
      const key = attr.name;
      if (!ATTR_KEYS.has(key)) continue;
      out[key] = attr.value?.content ?? '';
    }
    if (prop.type === NodeTypes.DIRECTIVE && prop.name === 'bind' && prop.arg?.type === NodeTypes.SIMPLE_EXPRESSION) {
      const key = prop.arg.content;
      if (!ATTR_KEYS.has(key)) continue;
      if (prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION) {
        const raw = prop.exp.content.trim();
        if (/^['"].*['"]$/.test(raw) || /^[\w.-]+$/.test(raw)) {
          out[key] = raw.replace(/^['"]|['"]$/g, '');
        }
      }
    }
  }
  return Object.keys(out).length ? out : {};
}