# Media Next: `MediaAssetNext`, `ImageAssetNext`, `VideoAssetNext`

Trial components (first version, API may change). They render **one element per asset**: a `<picture>` for images, a `<video>` for videos. The browser picks the crop, asset and file per breakpoint through `<source media>`, `srcset` and `sizes`. Do not render Vs/Vl duplicates hidden with `_visible-vs` / `_hidden-vl`, and do not use the `0px`/`1px` `sizes` workaround.

```astro
import { MediaAssetNext, ImageAssetNext, VideoAssetNext } from 'dastro/components';
```

| Component | Use for | Renders |
|---|---|---|
| `MediaAssetNext` | A CMS field that can hold an image or a video (default choice) | `<picture>` or `<video>` |
| `ImageAssetNext` | Image-only fields (logos, portraits, teasers) | `<picture>` |
| `VideoAssetNext` | Video-only fields | `<video>` |

## Mental model

- `data` is the **default asset**. It is used when no variant matches, and it is the only asset on browsers that ignore `media`.
- `variants` is an ordered list of `{ media, data, sizes?, videoResolution?, aspectRatio?, posterMaxWidth? }`. **The first matching `media` wins**, as with `<source>`. Optional fields default to the component prop of the same name.
- A variant with `data: null` is skipped, so you can pass optional CMS fields straight through.
- After migrating, the component `sizes` (and `aspectRatio`, `posterMaxWidth`) describe only the case where no variant matches.

## Named media queries (write `media` like this)

Custom media (`--vs`) do not work in HTML attributes. Do not write literal queries in templates either: keep one exported map next to the SCSS breakpoints and use it everywhere.

```ts
// src/config/media-queries.ts. Keep in sync with src/sass/root/_media-queries.scss.
export const mediaQueries = {
  vs: '(max-width: 899px)', // --vs
  vl: '(min-width: 900px)', // --vl
} as const;
```

```astro
import { mediaQueries } from '@/config/media-queries';
<MediaAssetNext data={data.mediaVl} variants={[{ media: mediaQueries.vs, data: data.mediaVs }]} />
```

A module needs a new query (e.g. an aspect-ratio breakpoint)? Add it to both files under the same name, and use the `@custom-media` name in the module's SCSS.

## Props

| Prop | Applies to | Default | Notes |
|---|---|---|---|
| `data` | all | required | Upload field queried with `...MediaNext`; `null` renders nothing |
| `variants` | all | `[]` | See the mental model above |
| `sizes` | image | `responsiveImage.sizes`, else `100vw` | Layout width of the default asset. Variants can override it |
| `priority` | image | `false` | Above the fold: `loading="eager"` + `fetchpriority="high"`. No effect on video |
| `alt` | all | CMS alt | Image `alt` / video `aria-label`. `""` = decorative |
| `cover` | all | `false` | Fill the parent box: `height: 100%`, `object-fit: cover`. Focal point: see below |
| `usePlaceholder` | `ImageAssetNext` | `true` | `base64` blur or `bgColor` until loaded |
| `videoResolution` | video | `'high'` | `'low' \| 'medium' \| 'high'` MP4 rendition. Variants can override it |
| `posterMaxWidth` | video | `1500` | Width of the Mux poster frame. Variants can override it |
| `aspectRatio` | video | asset ratio | CSS `aspect-ratio` of the `<video>`. Variants can override it. Images take theirs from the queried crop |
| `autoplay`, `muted`, `loop` | `VideoAssetNext` | `true` | Background-video defaults. `playsinline` is always set |
| `controls` | `VideoAssetNext` | `false` | |
| `class`, `aria-*`, `data-*` | all | | Set on the `<picture>` / `<video>`, e.g. `{...contentLinkAttrs({ url })}` |

Styling: the root is `<picture class="image-asset-next">` (with a child `<img>`) or `<video class="video-asset-next">`. Your `class` goes on that root. Style the image with `.your-class > img` or `:global(img)`.

## Migrating from `MediaAsset` / `ImageAsset` / `VideoAsset`

- Collapse each Vs/Vl pair into one component: Vl → `data`, Vs → a variant with `media: mediaQueries.vs`. Move each copy's `sizes`, `aspectRatio` and `posterMaxWidth` to where it belongs (component or variant). Drop the `1px` entries.
- **Drop attributes that only existed because of the duplicate**: `aria-hidden` on one copy, `_hidden-vs`/`_visible-vl` classes, `&&` guards around each copy, CSS that hides one copy. Do not copy them onto the single element: `aria-hidden` there would hide the asset from assistive tech.
- Delete CSS that targeted the old wrapper (`:global(.image-asset)`, `:global(picture)` fill hacks); use `cover` and style `.your-class` directly.

## GraphQL fragment (optional)

Existing upload fragments that query `responsiveImage { ...ResponsiveImage }` and `video { … }` work as they are; you do **not** need to switch. Add `MediaNext` only for new code or when you need `focalPoint` (used by `cover` on uncropped images). To add it, put this in `src/datocms/data/core/MediaNext.gql`. Imgix params differ per use, so query `responsiveImage` at each call site, aliased once per crop:

```graphql
fragment MediaNext on FileFieldInterface {
  focalPoint { x y }
  video {
    width
    height
    thumbnailUrl
    urlHighRes: mp4Url(res: high)
    urlMediumRes: mp4Url(res: medium)
    urlLowRes: mp4Url(res: low)
  }
}
```

The existing `ResponsiveImage` fragment (`src alt title width height base64 bgColor sizes`) fits as is. If you set `sizes` per call site, you can drop `sizes` from the query.

## Recipes

### Single image

```graphql
image { ...MediaNext responsiveImage(imgixParams: { w: 704 }) { ...ResponsiveImage } }
```

```astro
<ImageAssetNext data={data.image} sizes="(max-width: 899px) 88vw, 44vw" class="image" />
```

### Art-directed image (different crop per breakpoint, same CMS field)

```graphql
mediaVl: media { ...MediaNext responsiveImage(imgixParams: { w: 1500, h: 750, fit: crop }) { ...ResponsiveImage } }
mediaVs: media { ...MediaNext responsiveImage(imgixParams: { w: 800, h: 1000, fit: crop }) { ...ResponsiveImage } }
```

```astro
<MediaAssetNext
  data={data.mediaVl}
  variants={[{ media: mediaQueries.vs, data: data.mediaVs, sizes: '100vw' }]}
  sizes="100vw"
  class="media"
/>
```

Each `<source>` carries its own `width`/`height`, so the aspect ratio switches with the crop and there is no layout shift. Do not set an inline `aspect-ratio` on images: it would override the per-crop ratio. The same pattern works with two different CMS fields: pass `data.imageMobile` as the variant's `data`.

### Priority hero (above the fold)

The art-directed example plus `priority` and `cover`:

```astro
<MediaAssetNext
  data={data.mediaVl}
  variants={[{ media: mediaQueries.vs, data: data.mediaVs, posterMaxWidth: 800 }]}
  sizes="100vw"
  posterMaxWidth={1500}
  priority
  cover
  class="media"
/>
```

The preload scanner only fetches the `<source>` that matches, so the other crop is never downloaded. Without `priority`, images are lazy. `posterMaxWidth` only matters if an editor puts a video in the field.

### Video with a different box per breakpoint

```astro
<MediaAssetNext
  data={data.mediaLow}
  variants={[{ media: mediaQueries.wideAspectRatio, data: data.mediaHigh, aspectRatio: 1816 / 908 }]}
  aspectRatio={670 / 837}
/>
```

For videos, per-variant `aspectRatio` and posters are emitted as a small scoped `<style>` inside the `<video>` (`poster` is one URL; posters become `background-image`, so only the matching one downloads). No CSS workaround in the module. Images ignore `aspectRatio`: their ratio comes from each crop's `width`/`height`.

### Background video

```astro
<MediaAssetNext data={data.media} cover class="media" />
```

This renders `<video autoplay muted loop playsinline poster=…>` with one MP4 `<source>`. To serve a smaller file on mobile:

```astro
<VideoAssetNext
  data={data.video}
  variants={[{ media: mediaQueries.vs, data: data.video, videoResolution: 'medium' }]}
  cover
/>
```

Variants that resolve to the same file as `data` are deduplicated.

### Image on mobile, video on desktop

The image must be `data` (the fallback) and the video a variant:

```astro
<MediaAssetNext
  data={data.imageMobile}
  variants={[{ media: mediaQueries.vl, data: data.videoDesktop }]}
  cover
/>
```

This renders one `<video>` with a single `<source media="(min-width: 900px)">`. On mobile no source matches, so no video is downloaded and the image (as background poster) stays visible. On desktop the video's own poster frame shows until playback.

Limits, by design:
- The image poster is one URL (its `src` at the queried size): no `srcset`.
- Image variants next to a video are ignored, with a dev warning. Video `data` with an image variant ("video on mobile, image on desktop") also triggers a warning. Flip it: image as `data`, video as a variant with the opposite `media`.

## `cover` and focal point

With `cover`, the focal point of `data` becomes `object-position` **only if no rendition is imgix-cropped** (`fit=crop`/`facearea` or `rect` in any `src`, default or variant). Cropped renditions were already cut around the focal point (`fp-x`/`fp-y`), so they stay centered. On videos, only a focal point on a video upload is used, never the one of an image fallback.

## `sizes` guidance

- `sizes` describes the **rendered width** of the asset at each breakpoint, not the image file. Derive it from the layout: e.g. `(max-width: 899px) 88vw, 44vw`, or from the imgix width over the fluid base (`w / 1500 * 100vw` on Vl, `w / 400 * 100vw` on Vs).
- On an art-directed asset, give each variant the `sizes` for its own breakpoint. Never use `0px`/`1px` entries; a dev warning flags them.
- Lazy (non-`priority`) images get `auto, ` prepended automatically: `sizes="auto, 50vw"`. Browsers that support `sizes="auto"` (Chromium 126+, Firefox 150+) then use the real rendered width. Safari skips `auto` and uses the rest of the list, so a correct `sizes` still matters.
- `priority` images cannot use `auto` (it needs `loading="lazy"`), so it is stripped with a warning.

## Dev warnings (`[dastro/…]` in the server console)

| Warning | Fix |
|---|---|
| variant without `media` | Move the default asset to `data` |
| variant has no `responsiveImage` / is not a video | Query `responsiveImage(...)` for that alias, or see the mixed-media rules above |
| `data` is a video (ImageAssetNext) | Use `MediaAssetNext` |
| `sizes` contains `0px`/`1px` | Give each variant its own `sizes` |
| `sizes="auto"` with `priority` | Drop `auto` |

## Behaviour notes

- `<picture>` sources are re-evaluated on resize. `<video>` sources are chosen **once, at load**: resizing across a breakpoint does not swap the video.
- Videos load eagerly (autoplay). There is no lazy loading for video yet.
- The placeholder is taken from the default asset only; under a variant, its blur is stretched with `cover`.
