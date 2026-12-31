import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

const BARS = 16;

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M7 4.8c0-.9 1-1.5 1.8-1L19 10.9c.8.5.8 1.7 0 2.2L8.8 20.2c-.8.5-1.8-.1-1.8-1V4.8Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" />
    </svg>
  );
}

function VolumeIcon({ muted }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 9.5v5h3.4l4.1 3.4V6.1L7.4 9.5H4Z" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="m15.5 9.5 4.5 5m0-5-4.5 5" strokeLinecap="round" />
      ) : (
        <>
          <path d="M15.2 9.2a4 4 0 0 1 0 5.6" strokeLinecap="round" />
          <path d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Floating glass music player. Audio starts only after the user presses play.
 */
export default function MusicPlayer({ audio }) {
  const { playing, error, volume, toggle, setVolume, retry, levelsRef, trackTitle, trackArtist } = audio;
  const barsRef = useRef([]);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const levels = levelsRef?.current || { level: 0, bass: 0 };
      for (let i = 0; i < BARS; i += 1) {
        const bar = barsRef.current[i];
        if (!bar) continue;
        if (playing) {
          const wave =
            0.18 +
            0.82 *
              Math.abs(Math.sin(t * (2.1 + (i % 5) * 0.17) + i * 0.71)) *
              (0.42 + levels.level * 0.95 + levels.bass * 0.25);
          bar.style.transform = `scaleY(${Math.min(1, Math.max(0.1, wave)).toFixed(3)})`;
          bar.style.opacity = '0.95';
        } else {
          const idle = 0.12 + 0.1 * Math.abs(Math.sin(t * 0.8 + i * 0.55));
          bar.style.transform = `scaleY(${idle.toFixed(3)})`;
          bar.style.opacity = '0.42';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, levelsRef]);

  const percent = Math.round(volume * 100);

  return (
    <motion.aside
      className="glass-panel pointer-events-auto fixed right-3 z-40 w-[min(20.5rem,calc(100vw-1.5rem))] rounded-2xl px-3.5 py-3 sm:right-5 sm:w-[19.5rem] sm:px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 14, scale: 0.96 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      aria-label="Music player: Perfect by Ed Sheeran"
      data-testid="music-player"
    >
      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          onClick={error ? retry : toggle}
          whileTap={{ scale: 0.93 }}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gradient-to-br from-[#ffe1b8] via-[#ff9fbd] to-[#ffc795] text-[#2b0a1e] shadow-[0_6px_22px_rgba(255,92,146,0.45)] transition-shadow hover:shadow-[0_8px_28px_rgba(255,92,146,0.6)]"
          aria-label={error ? 'Retry loading the music' : playing ? 'Pause Perfect by Ed Sheeran' : 'Play Perfect by Ed Sheeran'}
          aria-pressed={error ? undefined : playing}
          data-testid="music-toggle"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </motion.button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.92rem] font-semibold tracking-[0.02em] text-[#fff2e8]">{trackTitle}</p>
          {error ? (
            <p className="truncate text-[0.64rem] font-medium uppercase tracking-[0.12em] text-[#ffb4ae]" role="status">
              Add /music/perfect.mp3
            </p>
          ) : (
            <p className="truncate text-[0.64rem] font-medium uppercase tracking-[0.2em] text-[#ffd6c2]/70">
              {trackArtist}
            </p>
          )}
        </div>

        <div className="flex h-8 flex-none items-end gap-[2.5px]" aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => (
            <span
              key={i}
              ref={(node) => {
                barsRef.current[i] = node;
              }}
              className="block h-7 w-[2.5px] origin-bottom rounded-full"
              style={{
                transform: 'scaleY(0.15)',
                background:
                  i % 3 === 0
                    ? 'linear-gradient(180deg, #ffe0b0, #ff9fbd)'
                    : i % 3 === 1
                      ? 'linear-gradient(180deg, #ffd08a, #ff7fae)'
                      : 'linear-gradient(180deg, #d9b4ff, #ff9fbd)',
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2.5">
        <span className="flex-none text-[#ffd9c4]/70">
          <VolumeIcon muted={volume === 0} />
        </span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(event) => setVolume(event.target.value)}
          className="volume-range h-1 w-full flex-1 cursor-pointer"
          style={{ '--vol': `${percent}%` }}
          aria-label="Music volume"
          aria-valuetext={`${percent} percent`}
          data-testid="music-volume"
        />
        <span className="w-7 flex-none text-right text-[0.6rem] tabular-nums tracking-wider text-[#ffd9c4]/60">
          {percent}
        </span>
      </div>
    </motion.aside>
  );
}
