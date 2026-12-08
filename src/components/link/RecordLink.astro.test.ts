import { expect, test } from 'vitest';
import { dastroContainerTest } from '../../../test/_testing-core/dastro-test.ts';
import { buildTestPageRecord } from '../../../test/_testing-core/routing-test-utils.ts';

// @ts-ignore
import RecordLink from './RecordLink.astro';

test('record link renders additional attributes', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('home'),
      'data-additional-attribute': 'test-value',
    },
  });

  expect(result).toContain('data-additional-attribute="test-value"');
});

test('record link renders its content without padding whitespace', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: { record: buildTestPageRecord('home') },
  });

  expect(result).toMatch(/>Title: home<\/a>/);
  expect(result).not.toMatch(/>\s+Title|home\s+<\/a>/);
});

test('record link appends query params to href', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('some-item'),
      query: { page: 'first', search: 'test' },
    },
  });

  expect(result).toContain('href="/some-item-de?page=first&amp;search=test"');
});

test('record link appends a hash fragment to href', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('some-item'),
      hash: 'section',
    },
  });

  expect(result).toContain('href="/some-item-de#section"');
});

test('record link combines query and hash on href', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('some-item'),
      query: { page: 2 },
      hash: 'top',
    },
  });

  expect(result).toContain('href="/some-item-de?page=2#top"');
});

test('record link to a target without a slug in the current locale has no href', async () => {
  const { renderToString } = await dastroContainerTest({ locale: 'fr_CH' });

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('german-only', {
        overrides: {
          _allTranslatedSlugLocales: [
            { locale: 'de', value: 'german-only-de' },
          ],
        },
      }),
      query: { page: 2 },
    },
  });

  // Never a link into another locale, and no half-built URL
  expect(result).toContain('<a ');
  expect(result).not.toContain('href');
  expect(result).not.toContain('german-only-de');
});

// Inside StructuredText, ItemLink passes `node` and the link's CMS meta as `attrs`.
const itemLinkNode = {
  type: 'itemLink',
  item: '123',
  meta: [{ id: 'target', value: '_blank' }],
  children: [],
};

test('record link applies target, rel and title from the CMS link meta', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('home'),
      node: itemLinkNode,
      attrs: { target: '_blank', rel: 'nofollow', title: 'Home page' },
    },
  });

  expect(result).toContain('target="_blank"');
  expect(result).toContain('rel="nofollow"');
  expect(result).toContain('title="Home page"');
  expect(result).not.toContain('node=');
  expect(result).not.toContain('attrs=');
});

test('record link props win over the CMS link meta', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: {
      record: buildTestPageRecord('home'),
      target: '_top',
      linkTitle: 'From props',
      attrs: { target: '_blank', title: 'From CMS' },
    },
  });

  expect(result).toContain('target="_top"');
  expect(result).toContain('title="From props"');
});

test('record link without CMS link meta opens in the same tab', async () => {
  const { renderToString } = await dastroContainerTest();

  const result = await renderToString(RecordLink, {
    props: { record: buildTestPageRecord('home') },
  });

  expect(result).toContain('target="_self"');
  expect(result).not.toContain('rel=');
});
