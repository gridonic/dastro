export type { AstroComponent, ClassValue } from './component.types';
export type { ContentLinkOptions } from './content-link/content-link-attrs.ts';

import LayoutBase from './layout/LayoutBase.astro';

import DebugView from './debug/DebugView.astro';
import DebugGridContainer from './debug/DebugGridContainer.astro';

import RecordLink from './link/RecordLink.astro';

import DefaultStructuredText from './common/DefaultStructuredText.astro';

import MediaAsset from './media/MediaAsset.astro';
import ImageAsset from './media/ImageAsset.astro';
import VideoAsset from './media/VideoAsset.astro';
import VideoPlayer from './media/VideoPlayer.astro';
import MediaAssetNext from './media/MediaAssetNext.astro';
import ImageAssetNext from './media/ImageAssetNext.astro';
import VideoAssetNext from './media/VideoAssetNext.astro';
export type {
  MediaAssetNextData,
  MediaVariant,
  ResponsiveImageNext,
  VideoNext,
  VideoResolution,
} from './media/media-next';

import Modules from './module/Modules.astro';
import HeaderModule from './module/HeaderModule.astro';

import ContentLinkUrl from './content-link/ContentLinkUrl.astro';
import ContentLinkSource from './content-link/ContentLinkSource.astro';
import ContentLinkGroup from './content-link/ContentLinkGroup.astro';
import ContentLinkBoundary from './content-link/ContentLinkBoundary.astro';
import { contentLinkAttrs } from './content-link/content-link-attrs.ts';

export {
  LayoutBase,
  DebugView,
  DebugGridContainer,
  RecordLink,
  DefaultStructuredText,
  MediaAsset,
  ImageAsset,
  VideoAsset,
  VideoPlayer,
  MediaAssetNext,
  ImageAssetNext,
  VideoAssetNext,
  HeaderModule,
  ContentLinkUrl,
  ContentLinkSource,
  ContentLinkGroup,
  ContentLinkBoundary,
  Modules,
  contentLinkAttrs,
};
