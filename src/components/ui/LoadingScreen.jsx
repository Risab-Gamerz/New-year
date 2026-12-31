import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { seededRandom } from '../../three/textures';

export default function LoadingScreen({ progress }) {
  const stars = useMemo(() => {
    const rand = seededRandom(99);
    return Array.from({ length: 34 }, (_, i) => ({
      left: `${rand() * 100}%`,
      top: `${rand() * 100}%`,
      size: 1 + rand() * 2.2,
      delay: rand() * 3,
      duration: 2.4 + rand() * 2.8,
      key: i,
    }));
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#03010c] px-6 text-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.8, ease: 'easeInOut' } }}
      role="status"
      aria-live="polite"
      aria-label={`Loading our little universe, ${progress}%`}
    >
      <div className="pointer-events-none absolute inset-0 fallback-starscape opacity-80" />
      <div className="pointer-events-none absolute inset-0">
        {stars.map((star) => (
          <span
            key={star.key}
            className="loading-star"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <p className="kicker mb-5 opacity-80">For Chenu, with love</p>
        <h1 className="font-script text-[clamp(3.1rem,11vw,5.4rem)] leading-[0.95] script-gradient drop-shadow-[0_10px_40px_rgba(255,80,145,0.35)]">
          A little universe
        </h1>
        <p className="mt-3 font-display text-[clamp(1.15rem,3.6vw,1.6rem)] italic tracking-wide text-[#ffe1d6]/85">
          is waking up just for you
        </p>

        <div className="mt-10 w-full max-w-[19rem]">
          <div
            className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out"
              style={{
                width: `${Math.max(4, progress)}%`,
                background: 'linear-gradient(90deg, #ffd08a, #ff8fb2 55%, #ffd0a0)',
                boxShadow: '0 0 18px rgba(255, 140, 175, 0.85)',
              }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[0.66rem] uppercase tracking-[0.28em] text-[#ffd9c9]/65">
            <span>Gathering the stars</span>
            <span className="tabular-nums text-[#ffe3cf]">{String(progress).padStart(3, '0')}%</span>
          </div>
        </div>

        <span className="heart-beat mt-12 text-2xl" aria-hidden="true">
          ❤
        </span>
      </div>
    </motion.div>
  );
}
