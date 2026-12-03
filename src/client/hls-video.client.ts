// PROTOTYPE (branch prototype/hls-video) — vanilla HLS playback for DatoCMS/Mux videos.
// Throwaway: answers "can we stream DatoCMS videos via HLS without a framework?".
//
// Strategy per <video data-hls-src>:
//  - hls.js (MSE / ManagedMediaSource) when supported — gives ABR control (capLevelToPlayerSize)
//  - native HLS (Safari / iOS, recent Chrome) otherwise
//  - MP4 (data-mp4-src) as last resort
// hls.js is imported dynamically, so pages without videos don't pay for it (size: see prototype page).
//
// Loading:
//  - data-hls-load="visible": attach when the video scrolls into view, pause when it leaves
//    (background loops: no streaming minutes for offscreen videos)
//  - data-hls-load="play": attach on first play() / click (players with a poster)

import type Hls from 'hls.js';

export type HlsEngine = 'hls.js' | 'native' | 'mp4' | 'none';
export type HlsPreference = 'hlsjs-first' | 'native-first' | 'mp4';

export interface HlsVideoState {
  engine: HlsEngine;
  attached: boolean;
  src: string | null;
  level: { index: number; width: number; height: number; bitrate: number } | null;
  levels: { width: number; height: number; bitrate: number }[];
  bandwidthEstimate: number | null;
  /** PROTOTYPE: segment bytes fetched by hls.js (not measurable for native/mp4 cross-origin) */
  bytesLoaded: number;
  fragments: number;
}

const states = new WeakMap<HTMLVideoElement, HlsVideoState>();
const instances = new WeakMap<HTMLVideoElement, Hls>();

export function getHlsVideoState(video: HTMLVideoElement) {
  const state = states.get(video);
  const hls = instances.get(video);
  if (state && hls) {
    state.bandwidthEstimate = Math.round(hls.bandwidthEstimate);
  }
  return state;
}

function preference(): HlsPreference {
  // PROTOTYPE: switchable via ?hls=hlsjs-first|native-first|mp4
  const p = new URLSearchParams(location.search).get('hls');
  return p === 'native-first' || p === 'mp4' ? p : 'hlsjs-first';
}

function canPlayNative(video: HTMLVideoElement) {
  return video.canPlayType('application/vnd.apple.mpegurl') !== '';
}

function emit(video: HTMLVideoElement) {
  video.dispatchEvent(new CustomEvent('hls-video:state', { bubbles: true }));
}

export async function attachHls(video: HTMLVideoElement): Promise<HlsVideoState> {
  const existing = states.get(video);
  if (existing?.attached) return existing;

  const hlsSrc = video.dataset.hlsSrc ?? null;
  const mp4Src = video.dataset.mp4Src ?? null;
  const pref = preference();
  const state: HlsVideoState = {
    engine: 'none',
    attached: true,
    src: null,
    level: null,
    levels: [],
    bandwidthEstimate: null,
    bytesLoaded: 0,
    fragments: 0,
  };
  states.set(video, state);

  const useMp4 = () => {
    if (!mp4Src) return;
    state.engine = 'mp4';
    state.src = mp4Src;
    video.src = mp4Src;
  };
  const useNative = () => {
    state.engine = 'native';
    state.src = hlsSrc;
    // canPlayType() can say "maybe" and still fail (e.g. headless Chrome) — fall back to MP4.
    video.addEventListener(
      'error',
      () => {
        if (state.engine !== 'native') return;
        console.warn('[hls-video] native HLS failed, falling back to MP4');
        useMp4();
        if (video.autoplay || video.dataset.hlsLoad === 'play') video.play().catch(() => {});
        emit(video);
      },
      { once: true },
    );
    video.src = hlsSrc!;
  };

  if (!hlsSrc || pref === 'mp4') {
    useMp4();
  } else if (pref === 'native-first' && canPlayNative(video)) {
    useNative();
  } else {
    const { default: HlsCtor } = await import('hls.js');
    if (HlsCtor.isSupported()) {
      const hls = new HlsCtor({
        capLevelToPlayerSize: true, // don't fetch 1080p for a 400px-wide teaser
        startLevel: -1,
      });
      instances.set(video, hls);
      state.engine = 'hls.js';
      state.src = hlsSrc;
      hls.on(HlsCtor.Events.MANIFEST_PARSED, (_e, data) => {
        state.levels = data.levels.map((l) => ({
          width: l.width,
          height: l.height,
          bitrate: l.bitrate,
        }));
        emit(video);
      });
      hls.on(HlsCtor.Events.LEVEL_SWITCHED, (_e, data) => {
        const l = hls.levels[data.level];
        state.level = {
          index: data.level,
          width: l.width,
          height: l.height,
          bitrate: l.bitrate,
        };
        emit(video);
      });
      hls.on(HlsCtor.Events.FRAG_LOADED, (_e, data) => {
        state.bytesLoaded += data.frag.stats.loaded;
        state.fragments++;
        emit(video);
      });
      hls.on(HlsCtor.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          console.warn('[hls-video] fatal error, falling back to MP4', data);
          hls.destroy();
          instances.delete(video);
          useMp4();
          emit(video);
        }
      });
      hls.loadSource(hlsSrc);
      hls.attachMedia(video);
    } else if (canPlayNative(video)) {
      useNative();
    } else {
      useMp4();
    }
  }

  emit(video);
  return state;
}

/** Wire up all `video[data-hls-src]` inside `root` (idempotent). */
export function initHlsVideos(root: ParentNode = document) {
  const videos = root.querySelectorAll<HTMLVideoElement>(
    'video[data-hls-src]:not([data-hls-init])',
  );

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          attachHls(video).then(() => {
            if (video.autoplay) video.play().catch(() => {});
          });
        } else if (!video.paused) {
          video.pause();
        }
      }
    },
    { rootMargin: '200px 0px' },
  );

  videos.forEach((video) => {
    video.dataset.hlsInit = '';
    if (video.dataset.hlsLoad === 'play') {
      // Attach lazily on the first play attempt.
      const play = video.play.bind(video);
      video.play = async () => {
        await attachHls(video);
        video.play = play;
        return play();
      };
      video.addEventListener(
        'play',
        () => {
          attachHls(video);
        },
        { once: true },
      );
    } else {
      observer.observe(video);
    }
  });
}
