import { parse as parseSfc } from '@vue/compiler-sfc';
import type { UiscopeConfig } from '../types.js';
import { parseScriptImports } from './parse-imports.js';

/**
 * 判断 Vue 文件是否消费设计库：脚本 import 或模板中出现库组件名。
 */
export function fileUsesLibrary(
  source: string,
  config: UiscopeConfig,
  libraryComponentNames: Set<string>,
): boolean {
  const { descriptor, errors } = parseSfc(source);
  if (errors.length) return false;

  const script =
    descriptor.scriptSetup?.content ?? descriptor.script?.content ?? '';
  if (parseScriptImports(script, config).some((b) => b.fromLibrary)) return true;

  const tpl = descriptor.template?.content ?? '';
  if (!tpl) return false;

  for (const name of libraryComponentNames) {
    const pascal = name;
    const kebab = name.replace(/([A-Z])/g, '-$1').replace(/^-/, '').toLowerCase();
    if (new RegExp(`<${pascal}[\\s/>]`, '').test(tpl)) return true;
    if (new RegExp(`<${kebab}[\\s/>]`, 'i').test(tpl)) return true;
  }

  for (const tag of config.consumerWrapperTags ?? []) {
    const kebab = tag.replace(/([A-Z])/g, '-$1').replace(/^-/, '').toLowerCase();
    if (new RegExp(`<${tag}[\\s/>]`, '').test(tpl)) return true;
    if (new RegExp(`<${kebab}[\\s/>]`, 'i').test(tpl)) return true;
  }

  return false;
}