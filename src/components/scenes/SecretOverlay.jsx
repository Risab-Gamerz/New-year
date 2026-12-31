import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * The quiet final message. Text arrives after a deliberate pause so the
 * words land softly, then a replay button lets her live it all again.
 */
export default function SecretOverlay({ reduced, onReplay }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setStep(1), reduced ? 1300 : 2900);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.32, delayChildren: 0.2 } },
  };
  const item = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-live="polite">
      <AnimatePresence mode="wait">
        {step === 0 ? (
          <motion.div
            key="secret-lead"
            className="flex h-full w-full items-center justify-center px-6 text-center"
            initial={{ opacity: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -14, filter: 'blur(8px)' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="font-script text-[clamp(2.7rem,8vw,6rem)] leading-[1.05] script-gradient drop-shadow-[0_12px_40px_rgba(255,80,145,0.35)]">
              One last thing, Chenu...
            </h2>
          </motion.div>
        ) : (
          <motion.div
            key="secret-final"
            className="secret-final flex h-full w-full flex-col items-center justify-end px-5 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              className="flex w-full max-w-3xl flex-col items-center"
              variants={container}
              initial="hidden"
              animate="show"
            >
              <motion.p
                variants={item}
                className="text-balance font-display text-[clamp(1.3rem,2.9vw,2.35rem)] font-medium leading-snug text-[#fff2ec] text-shadow-strong"
              >
                No matter how many new years come and go, I hope we keep creating beautiful reasons to smile
                together.
              </motion.p>
              <motion.p
                variants={item}
                className="mt-4 font-script text-[clamp(1.9rem,4.6vw,3.3rem)] leading-tight script-gradient drop-shadow-[0_8px_26px_rgba(255,80,145,0.3)] sm:mt-5"
              >
                You&apos;re one of my favourite chapters.
              </motion.p>
              <motion.div variants={item} className="mt-4 flex flex-col items-center gap-0.5 sm:mt-5">
                <p className="font-display text-[clamp(1rem,2vw,1.25rem)] italic text-[#ffe3d8]/85">Forever yours,</p>
                <p className="flex items-center gap-2 font-script text-[clamp(2.1rem,4.6vw,3.1rem)] leading-tight script-gradient">
                  Risab
                  <span
                    className="heart-beat text-[0.78em] leading-none"
                    style={{ WebkitTextFillColor: '#ff5d8f', color: '#ff5d8f' }}
                    aria-hidden="true"
                  >
                    ❤
                  </span>
                </p>
              </motion.div>
              <motion.div variants={item} className="pointer-events-auto mt-5 sm:mt-6">
                <button type="button" className="btn-quiet" onClick={onReplay} data-testid="replay">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4" strokeLinecap="round" />
                    <path d="M4.5 4.6v3.8h3.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Replay our universe
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
