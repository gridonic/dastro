import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { StructuredText } from '@datocms/astro';
import { describe, expect, it } from 'vitest';
import { stripTemplateLineBreakWhitespace } from './structured-text-whitespace.vite-plugin';

const span = (value: string, marks?: string[]) => ({
  type: 'span',
  value,
  ...(marks ? { marks } : {}),
});
const paragraph = (...children: unknown[]) => ({ type: 'paragraph', children });

async function render(...children: unknown[]) {
  const container = await AstroContainer.create();
  const html = await container.renderToString(StructuredText, {
    props: {
      data: { value: { schema: 'dast', document: { type: 'root', children } } },
    },
  });
  // Drop dev annotations, keep everything else byte-exact.
  return html.replace(/ data-astro-source-[a-z]+="[^"]*"/g, '');
}

describe('StructuredText whitespace (astro-boilerplate#36)', () => {
  it('renders inline links without padding', async () => {
    const html = await render(
      paragraph(
        span('zum '),
        {
          type: 'link',
          url: 'https://www.sbb.ch/de',
          children: [span('SBB Fahrplan')],
        },
        span('.'),
      ),
    );
    expect(html).toBe(
      '<p>zum <a href="https://www.sbb.ch/de">SBB Fahrplan</a>.</p>',
    );
  });

  it('renders empty paragraphs as truly empty (CSS :empty)', async () => {
    const html = await render(
      paragraph(span('Text')),
      paragraph(span('')),
      paragraph(),
    );
    expect(html).toBe('<p>Text</p><p></p><p></p>');
  });

  it('keeps real spaces between adjacent marks and links', async () => {
    const html = await render(
      paragraph(
        span('bold', ['strong']),
        span(' and '),
        span('both', ['strong', 'emphasis']),
        span(' '),
        { type: 'link', url: '/x', children: [span('link', ['emphasis'])] },
        span(' end'),
      ),
    );
    expect(html).toBe(
      '<p><strong>bold</strong> and <strong><em>both</em></strong> <a href="/x"><em>link</em></a> end</p>',
    );
  });

  it('renders line breaks without surrounding whitespace', async () => {
    const html = await render(paragraph(span('one\ntwo\nthree')));
    expect(html).toBe('<p>one<br>two<br>three</p>');
  });
});

describe('stripTemplateLineBreakWhitespace', () => {
  it('removes line-break whitespace in the template only', () => {
    const source = [
      '---',
      'const a = `x\n  y`;',
      '---',
      '<>',
      '  {a}',
      '</>',
      '<p>keep  this <b>and</b> this</p>',
      '',
    ].join('\n');
    expect(stripTemplateLineBreakWhitespace(source)).toBe(
      '---\nconst a = `x\n  y`;\n---\n<>{a}</><p>keep  this <b>and</b> this</p>',
    );
  });
});
