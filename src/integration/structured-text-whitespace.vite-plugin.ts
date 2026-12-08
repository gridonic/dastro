import { parse } from '@astrojs/compiler-rs';
import type { Plugin } from 'vite';

/**
 * Astro 7's compiler (compiler-rs) keeps the template's formatting whitespace
 * in `@datocms/astro`'s StructuredText components (e.g. the `<>\n  {…}\n</>`
 * wrapper in `Node.astro`). With `compressHTML: true` every rich-text node is
 * then rendered with a space around it: `zum <a> SBB </a> .`, `<p> </p>`.
 * Astro ≤6 (Go compiler) dropped it, and so does `compressHTML: 'jsx'`, which
 * dastro can't use globally (it breaks spacing in project templates).
 *
 * This plugin applies the 'jsx' rule to those components only: it removes
 * template text that is whitespace-only and contains a line break. Text
 * content, same-line spaces and the CMS values themselves are untouched.
 *
 * See https://github.com/gridonic/astro-boilerplate/issues/36
 */
const STRUCTURED_TEXT_COMPONENT =
  /[\\/]node_modules[\\/]@datocms[\\/]astro[\\/]src[\\/]StructuredText[\\/].*\.astro$/;

interface AstNode {
  type?: string;
  value?: unknown;
  start?: number;
  end?: number;
}

export function stripTemplateLineBreakWhitespace(
  source: string,
): string | undefined {
  const { ast, diagnostics } = parse(source);
  if (diagnostics.some((d) => d.severity === 'error')) return undefined;

  const root = (typeof ast === 'string' ? JSON.parse(ast) : ast) as {
    body?: unknown[];
  };

  const ranges: Array<[number, number]> = [];
  let positionsTrusted = true;

  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;

    const node = value as AstNode;
    if (
      node.type === 'JSXText' &&
      typeof node.value === 'string' &&
      /^\s*$/.test(node.value) &&
      node.value.includes('\n')
    ) {
      const { start, end } = node;
      // Bail out if offsets don't map onto the source (e.g. byte offsets).
      if (
        typeof start !== 'number' ||
        typeof end !== 'number' ||
        source.slice(start, end) !== node.value
      ) {
        positionsTrusted = false;
      } else {
        ranges.push([start, end]);
      }
      return;
    }

    Object.values(node).forEach(visit);
  };

  // Only the template; the frontmatter is TypeScript.
  visit(root.body ?? []);

  if (!positionsTrusted || ranges.length === 0) return undefined;

  let result = source;
  for (const [start, end] of ranges.sort((a, b) => b[0] - a[0])) {
    result = result.slice(0, start) + result.slice(end);
  }
  return result;
}

export function structuredTextWhitespaceVitePlugin(): Plugin {
  return {
    name: 'dastro:structured-text-whitespace',
    enforce: 'pre',
    transform: {
      // Must run before Astro compiles the component.
      order: 'pre',
      filter: { id: STRUCTURED_TEXT_COMPONENT },
      handler(source) {
        const code = stripTemplateLineBreakWhitespace(source);
        return code === undefined ? undefined : { code, map: null };
      },
    },
  };
}
