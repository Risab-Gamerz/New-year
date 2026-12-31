import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const TIMINGS_NORMAL = [0, 700, 3400, 6200, 8400, 10500];
const TIMINGS_REDUCED = [0, 1100, 2500, 3800, 5000, 6200];

const lineMotion = {
  initial: { opacity: 0, y: 20, filter: 'blur(10px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -14, filter: 'blur(8px)' },
  transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
};

/**
 * The opening mystery. Text appears line by line while the 3D particles
 * drift toward each other. The button waits until the heart is ready.
 */
export default function OpeningOverlay({ runId, reduced, onEnter, onStepChange }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    setStep(0);
    onStepChange?.(0);
    const timings = reduced ? TIMINGS_REDUCED : TIMINGS_NORMAL;
    const timers = [1, 2, 3, 4, 5].map((target) =>
      window.setTimeout(() => {
        setStep((current) => Math.max(current, target));
      }, timings[target]),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, reduced]);

  useEffect(() => {
    onStepChange?.(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const skipToEnd = () => {
    setStep((current) => Math.max(current, 5));
  };

  let line = null;
  if (step === 1) {
    line = (
      <motion.p
        key="line-1"
        {...lineMotion}
        className="max-w-4xl font-display text-[clamp(2rem,6.4vw,4.7rem)] font-medium italic leading-[1.1] title-gradient text-shadow-strong"
      >
        Some stories are too beautiful to be ordinary...
      </motion.p>
    );
  } else if (step === 2) {
    line = (
      <motion.p
        key="line-2"
        {...lineMotion}
        className="max-w-4xl font-display text-[clamp(1.85rem,5.4vw,4rem)] font-medium leading-[1.12] title-gradient text-shadow-strong"
      >
        And this one is about two people.
      </motion.p>
    );
  } else if (step === 3) {
    line = (
      <motion.p
        key="line-3"
        {...lineMotion}
        className="font-script text-[clamp(4rem,14vw,9rem)] leading-[1.3] script-gradient drop-shadow-[0_14px_44px_rgba(255,80,145,0.4)]"
      >
        Hey Chenu...
      </motion.p>
    );
  } else if (step === 4) {
    line = (
      <motion.p
        key="line-4"
        {...lineMotion}
        className="max-w-4xl font-display text-[clamp(1.85rem,5.4vw,4rem)] font-medium leading-[1.14] title-gradient text-shadow-strong"
      >
        Someone made something special for you.
      </motion.p>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-30" aria-live="polite">
      {step < 5 && (
        <motion.button
          type="button"
          onClick={skipToEnd}
          className="glass-chip pointer-events-auto absolute right-4 font-cinzel uppercase tracking-[0.2em] transition-colors hover:text-white sm:right-7"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
        >
          Skip intro
        </motion.button>
      )}

      {step > 0 && step < 5 && (
        <motion.div
          className="flex h-full w-full items-center justify-center px-6 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <AnimatePresence mode="wait">{line}</AnimatePresence>
        </motion.div>
      )}

      {step >= 5 && (
        <motion.div
          className="intro-cta flex h-full w-full flex-col items-center justify-end px-5 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7 }}
        >
          <motion.div
            className="flex w-full max-w-2xl flex-col items-center"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="kicker intro-eyebrow mb-3">A little universe for Chenu</p>
            <p className="intro-secondary font-script text-[clamp(2.4rem,6vw,3.8rem)] leading-[1.3] script-gradient drop-shadow-[0_10px_30px_rgba(255,80,145,0.4)]">
              Hey Chenu...
            </p>
            <p className="mt-2 max-w-xl font-display text-[clamp(1.2rem,3.2vw,1.9rem)] font-medium leading-snug text-[#fff0e8]/95 text-shadow-strong">
              Someone made something special for you.
            </p>
            <motion.button
              type="button"
              onClick={onEnter}
              className="btn-primary pointer-events-auto mt-6 whitespace-nowrap !px-6 !py-4 !text-[clamp(0.66rem,2.25vw,0.86rem)] !tracking-[0.12em] sm:!px-9"
              whileTap={{ scale: 0.97 }}
              data-testid="enter-universe"
            >
              ENTER OUR LITTLE UNIVERSE ✨
            </motion.button>
            <p className="mt-3 text-[0.64rem] uppercase tracking-[0.24em] text-[#ffe1d4]/55">
              Best with sound on
            </p>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
