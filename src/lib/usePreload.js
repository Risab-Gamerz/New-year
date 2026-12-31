import { useEffect, useRef, useState } from 'react';
import { PHOTOS } from './constants';
import { assetUrl } from './assetUrl';

/**
 * Preloads fonts, photos and audio metadata while reporting real progress.
 * A safety timeout makes sure the loader can never get stuck.
 */
export function useUniversePreload(onReady, reducedMotion = false) {
  const [progress, setProgress] = useState(0);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    let cancelled = false;
    let done = 0;
    let finished = false;
    const total = 9; // fonts + 6 photos + audio metadata + short cinematic pause

    const finish = () => {
      if (finished || cancelled) return;
      finished = true;
      setProgress(100);
      window.setTimeout(() => {
        if (!cancelled) onReadyRef.current?.();
      }, 550);
    };

    const bump = () => {
      if (cancelled || finished) return;
      done = Math.min(total, done + 1);
      setProgress(Math.round((done / total) * 100));
      if (done >= total) finish();
    };

    // Fonts
    if (document.fonts?.load) {
      const loads = [
        document.fonts.load('700 24px Cinzel'),
        document.fonts.load('600 24px "Cormorant Garamond"'),
        document.fonts.load('italic 500 24px "Cormorant Garamond"'),
        document.fonts.load('400 24px "Great Vibes"'),
        document.fonts.load('500 24px Caveat'),
        document.fonts.load('500 24px Manrope'),
      ];
      Promise.allSettled(loads).then(bump, bump);
    } else {
      bump();
    }

    // Photos
    PHOTOS.forEach((photo) => {
      const img = new Image();
      img.onload = bump;
      img.onerror = bump;
      img.src = photo.src;
    });

    // Audio metadata only. Nothing is played here.
    try {
      const probe = new Audio();
      probe.preload = 'metadata';
      probe.addEventListener('loadedmetadata', bump, { once: true });
      probe.addEventListener('error', bump, { once: true });
      probe.src = assetUrl('/music/perfect.mp3');
      probe.load();
    } catch {
      bump();
    }

    const pauseTimer = window.setTimeout(bump, reducedMotion ? 350 : 1500);
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled && !finished) finish();
    }, 7000);

    return () => {
      cancelled = true;
      window.clearTimeout(pauseTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [reducedMotion]);

  return progress;
}
