// Types and small pure helpers shared by MediaAssetNext, ImageAssetNext and VideoAssetNext.
// Consumer guide: consumer-docs/media-next.md

type Maybe<T> = T | null | undefined;

/** Shape of `responsiveImage { ...ResponsiveImage }` (see the `MediaNext.gql` fragment in the consumer doc). */
export interface ResponsiveImageNext {
  src: string;
  width: number;
  height: number;
  alt?: Maybe<string>;
  title?: Maybe<string>;
  base64?: Maybe<string>;
  bgColor?: Maybe<string>;
  sizes?: Maybe<string>;
  srcSet?: Maybe<string>;
}

/** Shape of `video { ... }` on an upload (see the `MediaNext.gql` fragment). */
export interface VideoNext {
  width: number;
  height: number;
  thumbnailUrl?: Maybe<string>;
  urlHighRes?: Maybe<string>;
  urlMediumRes?: Maybe<string>;
  urlLowRes?: Maybe<string>;
}

/** One DatoCMS upload field (`FileFieldInterface`) queried with the `MediaNext` fragment. */
export interface MediaAssetNextData {
  responsiveImage?: Maybe<ResponsiveImageNext>;
  video?: Maybe<VideoNext>;
  /** Upload focal point in 0..1, used as `object-position` when `cover` is set. */
  focalPoint?: Maybe<{ x: number; y: number }>;
}

export type VideoResolution = 'low' | 'medium' | 'high';

/**
 * Art direction: use `data` of this variant while `media` matches.
 * Variants are checked in order, first match wins; the component's own `data` is the fallback.
 */
export interface MediaVariant {
  /** Media query, e.g. `(max-width: 899px)`. Use the project's named media queries (consumer doc). */
  media: string;
  /** `null`/`undefined` skips the variant (optional CMS field left empty). */
  data: Maybe<MediaAssetNextData>;
  /** Image only: `sizes` while this variant is active. Defaults to the component `sizes`. */
  sizes?: string;
  /** Video only: rendition for this variant. Defaults to the component `videoResolution`. */
  videoResolution?: VideoResolution;
  /** Video only: CSS aspect-ratio while this variant matches. Defaults to the component `aspectRatio`. */
  aspectRatio?: number;
  /** Video only: poster width of this variant's video. Defaults to the component `posterMaxWidth`. */
  posterMaxWidth?: number;
}

export function warnDev(component: string, message: string): void {
  if (import.meta.env?.DEV) {
    console.warn(`[dastro/${component}] ${message}`);
  }
}

/** Drops variants without data, warns about variants without `media`. */
export function usableVariants(
  component: string,
  variants: MediaVariant[] | undefined,
): MediaVariant[] {
  return (variants ?? []).filter((variant) => {
    if (!variant.media?.trim()) {
      warnDev(
        component,
        'variant without `media` ignored. Put the default asset in `data`, not in `variants`.',
      );
      return false;
    }
    return Boolean(variant.data);
  });
}

/**
 * `sizes` for one `<source>`/`<img>`. Lazy images get `auto, ` prepended: browsers that support
 * `sizes="auto"` use the rendered width, others fall back to the rest of the list.
 */
export function resolveSizes(
  component: string,
  sizes: Maybe<string>,
  priority: boolean,
): string {
  const value = sizes?.trim() || '100vw';
  const hasAuto = /^auto\s*(,|$)/.test(value);

  if (/(^|,)\s*(\([^)]*\)\s*)?[01]px\s*(,|$)/.test(value)) {
    warnDev(
      component,
      `sizes="${value}" contains a 0px/1px entry. That Vs/Vl workaround is not needed with variants: give each variant its own \`sizes\`.`,
    );
  }

  if (priority) {
    if (hasAuto) {
      warnDev(
        component,
        '`sizes="auto"` needs lazy loading; ignored because `priority` is set.',
      );
      return value.replace(/^auto\s*,?\s*/, '') || '100vw';
    }
    return value;
  }

  return hasAuto ? value : `auto, ${value}`;
}

/** Same candidates as @datocms/astro `<Image>`: the imgix `dpr` param scales the queried size. */
export function buildSrcSet(image: ResponsiveImageNext): string {
  if (image.srcSet) {
    return image.srcSet;
  }

  return [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]
    .map((dpr) => {
      const width = Math.floor(image.width * dpr);
      if (width < 50) {
        return null;
      }
      const url = new URL(image.src);
      if (dpr !== 1) {
        url.searchParams.set('dpr', String(dpr));
      }
      return `${url.toString()} ${width}w`;
    })
    .filter(Boolean)
    .join(', ');
}

export function videoUrl(
  video: VideoNext,
  resolution: VideoResolution = 'high',
): string | undefined {
  const url =
    resolution === 'low'
      ? video.urlLowRes
      : resolution === 'medium'
        ? video.urlMediumRes
        : video.urlHighRes;
  return (
    url ??
    video.urlHighRes ??
    video.urlMediumRes ??
    video.urlLowRes ??
    undefined
  );
}

/** Mux thumbnail as WebP at the first frame, capped at `maxWidth`. */
export function videoPosterUrl(
  video: VideoNext,
  maxWidth: number,
): string | undefined {
  if (!video.thumbnailUrl) {
    return undefined;
  }
  const url = new URL(video.thumbnailUrl.replace(/\.jpg(\?|$)/, '.webp$1'));
  url.searchParams.set('time', '0');
  url.searchParams.set(
    'width',
    String(Math.min(video.width || maxWidth, maxWidth)),
  );
  return url.toString();
}

/**
 * True when imgix already cropped the rendition (`fit=crop|facearea` or `rect`). It cropped around
 * the focal point (`fp-x`/`fp-y`), so the original focal point no longer maps onto the result.
 */
export function isCropped(src: Maybe<string>): boolean {
  if (!src) {
    return false;
  }
  try {
    const params = new URL(src).searchParams;
    return (
      params.has('rect') ||
      ['crop', 'facearea'].includes(params.get('fit') ?? '')
    );
  } catch {
    return false;
  }
}

/**
 * `object-position` from the focal point of `data`, for `cover`. Only when no rendered image is
 * imgix-cropped (see `isCropped`); otherwise the browser default (center) applies.
 */
export function objectPosition(
  focalPoint: MediaAssetNextData['focalPoint'],
  renditionSrcs: Maybe<string>[] = [],
): string | undefined {
  if (!focalPoint || renditionSrcs.some(isCropped)) {
    return undefined;
  }
  return `${Math.round(focalPoint.x * 100)}% ${Math.round(focalPoint.y * 100)}%`;
}

let scopeCounter = 0;

/** Unique value for a `data-media-asset-next` attribute that scoped CSS can target. */
export function nextScopeId(): string {
  scopeCounter += 1;
  return `m${scopeCounter.toString(36)}`;
}

/**
 * CSS for per-variant declarations. `layers` are in variant order (first match wins) and end with
 * the default (no `media`); they are emitted in reverse so the first matching variant comes last.
 */
export function scopedCss(
  selector: string,
  layers: { media?: string; declarations: string[] }[],
): string {
  return [...layers]
    .reverse()
    .filter((layer) => layer.declarations.length > 0)
    .map((layer) => {
      const rule = `${selector}{${layer.declarations.join(';')}}`;
      return layer.media ? `@media ${layer.media}{${rule}}` : rule;
    })
    .join('');
}
