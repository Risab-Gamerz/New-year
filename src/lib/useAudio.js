import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl } from './assetUrl';

const TRACK_SRC = assetUrl('/music/perfect.mp3');
const INITIAL_VOLUME = 0.72;

/**
 * One shared audio element for the whole experience.
 * Audio never starts on its own: play() only runs after a click or tap.
 */
export function useAudio() {
  const audioRef = useRef(null);
  const ctxRef = useRef(null);
  const analyserRef = useRef(null);
  const dataRef = useRef(null);
  const levelsRef = useRef({ level: 0, bass: 0 });
  const [state, setState] = useState({
    playing: false,
    ready: false,
    error: false,
    volume: INITIAL_VOLUME,
    duration: 0,
  });

  useEffect(() => {
    const audio = new Audio();
    audio.src = TRACK_SRC;
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = INITIAL_VOLUME;
    audioRef.current = audio;

    const onReady = () =>
      setState((s) => ({ ...s, ready: true, error: false, duration: Number.isFinite(audio.duration) ? audio.duration : s.duration }));
    const onError = () => setState((s) => ({ ...s, ready: false, error: true, playing: false }));
    const onPlay = () => setState((s) => ({ ...s, playing: true, error: false }));
    const onPause = () => setState((s) => ({ ...s, playing: false }));
    const onMeta = () =>
      setState((s) => ({ ...s, ready: true, error: false, duration: Number.isFinite(audio.duration) ? audio.duration : 0 }));

    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('canplay', onReady);
    audio.addEventListener('canplaythrough', onReady);
    audio.addEventListener('error', onError);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);
    audio.load();

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('canplay', onReady);
      audio.removeEventListener('canplaythrough', onReady);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onPause);
      audio.src = '';
      audioRef.current = null;
      try {
        ctxRef.current?.close?.();
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Smooth levels for the visualizer. Uses the analyser when available,
  // and a gentle synthetic pulse otherwise.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const audio = audioRef.current;
      let targetLevel = 0;
      let targetBass = 0;
      if (audio && !audio.paused && !audio.ended) {
        const analyser = analyserRef.current;
        const data = dataRef.current;
        if (analyser && data) {
          analyser.getByteFrequencyData(data);
          const n = data.length;
          const bassEnd = Math.max(2, Math.floor(n * 0.14));
          const midEnd = Math.max(bassEnd + 1, Math.floor(n * 0.55));
          let bassSum = 0;
          let midSum = 0;
          for (let i = 0; i < bassEnd; i += 1) bassSum += data[i];
          for (let i = bassEnd; i < midEnd; i += 1) midSum += data[i];
          targetBass = Math.min(1, bassSum / (bassEnd * 190));
          targetLevel = Math.min(1, (bassSum + midSum) / ((bassEnd + midEnd - bassEnd) * 155));
        } else {
          const t = performance.now() / 1000;
          targetLevel = 0.36 + 0.26 * Math.abs(Math.sin(t * 2.1)) + 0.12 * Math.abs(Math.sin(t * 5.3));
          targetBass = 0.32 + 0.34 * Math.abs(Math.sin(t * 1.35));
        }
      }
      const levels = levelsRef.current;
      const ease = targetLevel > levels.level ? 0.28 : 0.08;
      levels.level += (targetLevel - levels.level) * ease;
      levels.bass += (targetBass - levels.bass) * ease;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const ensureGraph = useCallback(() => {
    if (ctxRef.current || !audioRef.current) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audioRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      dataRef.current = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // The audio element still plays even if Web Audio is unavailable.
    }
  }, []);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.error) {
      setState((s) => ({ ...s, error: true }));
      return;
    }
    ensureGraph();
    try {
      if (ctxRef.current?.state === 'suspended') ctxRef.current.resume().catch(() => {});
    } catch {
      /* ignore */
    }
    const promise = audio.play();
    if (promise?.catch) {
      promise.catch(() => {
        if (audio.error) setState((s) => ({ ...s, error: true, playing: false }));
      });
    }
  }, [ensureGraph]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) play();
    else pause();
  }, [play, pause]);

  const setVolume = useCallback((value) => {
    const audio = audioRef.current;
    const next = Math.min(1, Math.max(0, Number(value) || 0));
    if (audio) audio.volume = next;
    setState((s) => ({ ...s, volume: next }));
  }, []);

  const retry = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setState((s) => ({ ...s, error: false }));
    audio.load();
  }, []);

  return {
    ...state,
    trackTitle: 'Perfect',
    trackArtist: 'Ed Sheeran',
    levelsRef,
    toggle,
    play,
    pause,
    setVolume,
    retry,
  };
}
