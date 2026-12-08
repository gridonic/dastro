import { describe, expect, it } from 'vitest';
import {
  buildSrcSet,
  isCropped,
  objectPosition,
  resolveSizes,
  scopedCss,
  usableVariants,
  videoUrl,
} from './media-next';

describe('resolveSizes', () => {
  it('prepends auto for lazy images', () => {
    expect(resolveSizes('T', '50vw', false)).toBe('auto, 50vw');
    expect(resolveSizes('T', undefined, false)).toBe('auto, 100vw');
    expect(resolveSizes('T', 'auto, 50vw', false)).toBe('auto, 50vw');
  });

  it('keeps sizes as-is for priority images and strips auto', () => {
    expect(resolveSizes('T', '50vw', true)).toBe('50vw');
    expect(resolveSizes('T', 'auto, 50vw', true)).toBe('50vw');
    expect(resolveSizes('T', 'auto', true)).toBe('100vw');
  });
});

describe('buildSrcSet', () => {
  it('scales the queried size with dpr and skips tiny candidates', () => {
    const srcset = buildSrcSet({
      src: 'https://www.datocms-assets.com/1/a.jpg?w=160&h=100',
      width: 160,
      height: 100,
    });
    expect(srcset.split(', ')[0]).toBe(
      'https://www.datocms-assets.com/1/a.jpg?w=160&h=100&dpr=0.5 80w',
    );
    expect(srcset).toContain('a.jpg?w=160&h=100 160w');
  });

  it('prefers a queried srcSet', () => {
    expect(buildSrcSet({ src: 'x', width: 1, height: 1, srcSet: 'q 1w' })).toBe(
      'q 1w',
    );
  });
});

describe('usableVariants', () => {
  it('drops variants without media or data', () => {
    const data = { responsiveImage: { src: 'x', width: 1, height: 1 } };
    expect(
      usableVariants('T', [
        { media: '', data },
        { media: '(max-width: 899px)', data: null },
        { media: '(max-width: 899px)', data },
      ]),
    ).toHaveLength(1);
  });
});

describe('videoUrl', () => {
  it('falls back to another rendition', () => {
    expect(videoUrl({ width: 1, height: 1, urlHighRes: 'h' }, 'low')).toBe('h');
  });
});

describe('objectPosition', () => {
  const fp = { x: 0.2, y: 0.75 };

  it('uses the focal point on uncropped renditions', () => {
    expect(objectPosition(fp, ['https://x.test/a.jpg?w=800'])).toBe('20% 75%');
  });

  it('skips it when imgix already cropped a rendition', () => {
    expect(
      isCropped('https://x.test/a.jpg?w=800&h=600&fit=crop&fp-x=0.2'),
    ).toBe(true);
    expect(isCropped('https://x.test/a.jpg?rect=0,0,10,10')).toBe(true);
    expect(isCropped('https://x.test/a.jpg?w=800&fit=max')).toBe(false);
    expect(
      objectPosition(fp, [
        'https://x.test/a.jpg?w=800',
        'https://x.test/a.jpg?w=8&h=9&fit=crop',
      ]),
    ).toBeUndefined();
  });
});

describe('scopedCss', () => {
  it('emits the default first and the first variant last (first match wins)', () => {
    expect(
      scopedCss('v', [
        { media: '(a)', declarations: ['x: 1'] },
        { media: '(b)', declarations: [] },
        { declarations: ['x: 0'] },
      ]),
    ).toBe('v{x: 0}@media (a){v{x: 1}}');
  });
});
