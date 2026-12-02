import { type ElementNode, NodeTypes, parse } from '@vue/compiler-dom';
import type { FileTemplateHints } from '../types.js';

const REPEATABLE_TAGS = new Set(['li', 'div', 'article', 'tr', 'option']);
const CJK = /[\u4e00-\u9fff]/;

export function analyzeTemplateHints(template: string | undefined): FileTemplateHints {
  const empty: FileTemplateHints = {
    vForCount: 0,
    vForOnRepeatableTags: 0,
    staticChineseLiterals: [],
  };
  if (!template?.trim()) return empty;

  let ast;
  try {
    ast = parse(template, { comments: false });
  } catch {
    return empty;
  }

  const hints = { ...empty, staticChineseLiterals: [] as FileTemplateHints['staticChineseLiterals'] };

  const walk = (node: ElementNode) => {
    let hasFor = false;
    for (const prop of node.props) {
      if (prop.type === NodeTypes.DIRECTIVE && prop.name === 'for') {
        hasFor = true;
        hints.vForCount++;
        if (REPEATABLE_TAGS.has(node.tag.toLowerCase())) hints.vForOnRepeatableTags++;
      }
      if (prop.type === NodeTypes.ATTRIBUTE) {
        const val = prop.value?.content ?? '';
        if (val && CJK.test(val) && ['placeholder', 'title', 'aria-label', 'label'].includes(prop.name)) {
          hints.staticChineseLiterals.push({
            attr: prop.name,
            preview: val.slice(0, 40),
          });
        }
      }
    }
    if (!hasFor) {
      for (const prop of node.props) {
        if (prop.type === NodeTypes.DIRECTIVE && prop.name === 'bind' && prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION) {
          const key = prop.arg?.type === NodeTypes.SIMPLE_EXPRESSION ? prop.arg.content : '';
          const raw = prop.exp.content.trim();
          if (
            ['placeholder', 'title', 'aria-label', 'label'].includes(key)
            && /^['"]/.test(raw)
            && CJK.test(raw)
          ) {
            hints.staticChineseLiterals.push({
              attr: key,
              preview: raw.replace(/^['"]|['"]$/g, '').slice(0, 40),
            });
          }
        }
      }
    }
    for (const child of node.children) {
      if (child.type === NodeTypes.ELEMENT) walk(child as ElementNode);
    }
  };

  for (const child of ast.children) {
    if (child.type === NodeTypes.ELEMENT) walk(child as ElementNode);
  }

  return hints;
}