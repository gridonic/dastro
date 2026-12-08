import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import MediaAssetNext from './MediaAssetNext.astro';

const image = (w: number, h: number) => ({
  responsiveImage: {
    src: `https://www.datocms-assets.com/1/a.jpg?w=${w}&h=${h}&fit=crop`,
    width: w,
    height: h,
    alt: 'Alt',
  },
});
const video = {
  video: {
    width: 1920,
    height: 1080,
    thumbnailUrl: 'https://image.mux.com/abc/thumbnail.jpg',
    urlHighRes: 'https://stream.mux.com/abc/high.mp4',
    urlMediumRes: 'https://stream.mux.com/abc/medium.mp4',
    urlLowRes: 'https://stream.mux.com/abc/low.mp4',
  },
};

async function render(props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(MediaAssetNext, { props });
}

const count = (html: string, tag: string) =>
  (html.match(new RegExp(`<${tag}[\\s>]`, 'g')) ?? []).length;

describe('MediaAssetNext', () => {
  it('renders an art-directed image as one <picture>', async () => {
    const html = await render({
      data: image(1500, 750),
      variants: [{ media: '(max-width: 899px)', data: image(800, 1000) }],
      sizes: '100vw',
      priority: true,
      class: 'media',
    });
    expect(count(html, 'picture')).toBe(1);
    expect(count(html, 'img')).toBe(1);
    expect(html).toContain('class="image-asset-next media"');
    expect(html).toContain('media="(max-width: 899px)"');
    expect(html).toContain('width="800" height="1000"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('loading="eager"');
    expect(html).not.toContain('auto,');
  });

  it('uses sizes="auto, …" for lazy images', async () => {
    const html = await render({ data: image(800, 600), sizes: '50vw' });
    expect(html).toContain('sizes="auto, 50vw"');
    expect(html).toContain('loading="lazy"');
  });

  it('renders a background video as one <video>, deduping same-file variants', async () => {
    const html = await render({
      data: video,
      variants: [
        { media: '(max-width: 899px)', data: video, videoResolution: 'medium' },
        { media: '(min-width: 2000px)', data: video },
      ],
    });
    expect(count(html, 'video')).toBe(1);
    expect(count(html, 'source')).toBe(2);
    expect(html).toContain(
      'media="(max-width: 899px)" src="https://stream.mux.com/abc/medium.mp4"',
    );
    expect(html).toMatch(/autoplay/);
    expect(html).toMatch(/muted/);
    expect(html).toContain(
      'poster="https://image.mux.com/abc/thumbnail.webp?time=0&amp;width=1500"',
    );
  });

  it('renders image-mobile / video-desktop as one <video>, each with its own poster', async () => {
    const html = await render({
      data: image(800, 1000),
      variants: [{ media: '(min-width: 900px)', data: video }],
    });
    expect(count(html, 'video')).toBe(1);
    expect(count(html, 'picture')).toBe(0);
    expect(count(html, 'source')).toBe(1);
    expect(html).not.toContain('poster=');
    expect(html).toContain(
      'background-image: url("https://www.datocms-assets.com/1/a.jpg?w=800&h=1000&fit=crop")',
    );
    expect(html).toMatch(
      /@media \(min-width: 900px\)\{[^}]*background-image: url\("https:\/\/image\.mux\.com/,
    );
    expect(html).toContain('aria-label="Alt"');
  });

  it('applies the focal point only to uncropped images', async () => {
    const focalPoint = { x: 0.2, y: 0.75 };
    const uncropped = {
      responsiveImage: {
        src: 'https://www.datocms-assets.com/1/a.jpg?w=800',
        width: 800,
        height: 600,
      },
      focalPoint,
    };
    expect(await render({ data: uncropped, cover: true })).toContain(
      'object-position: 20% 75%',
    );
    expect(
      await render({ data: { ...image(800, 600), focalPoint }, cover: true }),
    ).not.toContain('object-position');
  });

  it('renders per-variant aspect ratio and poster as scoped CSS inside the <video>', async () => {
    const mobileVideo = {
      video: {
        ...video.video,
        thumbnailUrl: 'https://image.mux.com/m/thumbnail.jpg',
      },
    };
    const html = await render({
      data: video,
      variants: [
        {
          media: '(max-width: 899px)',
          data: mobileVideo,
          aspectRatio: 0.8,
          posterMaxWidth: 800,
        },
      ],
      aspectRatio: 2,
    });
    const id = html.match(/data-media-asset-next="(m\w+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).not.toContain('poster=');
    expect(html).not.toContain('style="aspect-ratio');
    expect(html).toMatch(/<video[^>]*>[\s\S]*<style>[\s\S]*<\/style><\/video>/);
    const sel = `video[data-media-asset-next="${id}"]`;
    expect(html).toContain(
      `${sel}{aspect-ratio: 2;background-position: center;background-size: cover;background-repeat: no-repeat;` +
        'background-image: url("https://image.mux.com/abc/thumbnail.webp?time=0&width=1500")}',
    );
    expect(html).toContain(
      `@media (max-width: 899px){${sel}{aspect-ratio: 0.8;background-image: url("https://image.mux.com/m/thumbnail.webp?time=0&width=800")}}`,
    );
  });

  it('keeps the plain poster and inline aspect ratio when variants do not change them', async () => {
    const html = await render({
      data: video,
      variants: [
        { media: '(max-width: 899px)', data: video, videoResolution: 'medium' },
      ],
      aspectRatio: 2,
    });
    expect(html).toContain('poster=');
    expect(html).toContain('style="aspect-ratio: 2"');
    expect(html).not.toContain('<style');
  });

  it('renders nothing without data', async () => {
    const html = await render({ data: null });
    expect(count(html, 'picture') + count(html, 'video')).toBe(0);
  });
});
