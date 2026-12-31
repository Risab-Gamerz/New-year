import { AnimatePresence, motion } from 'framer-motion';

/**
 * Typography layer for the grand finale. The heart, wings, shockwave and
 * fireworks live in the WebGL scene. This layer reveals the words on cue.
 */
export default function FinaleOverlay({ stage, onContinue }) {
  return (
    <div className="finale-overlay">
      <AnimatePresence>
        {stage <= 1 && (
          <motion.p
            key="lead"
            className="absolute inset-x-4 bottom-[15vh] text-center font-display text-[clamp(1.7rem,4.8vw,3.3rem)] font-medium italic leading-tight title-gradient text-shadow-strong sm:bottom-[16vh]"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            Look closely, Chenu...
          </motion.p>
        )}
      </AnimatePresence>

      {stage >= 3 && (
        <div className="finale-type-wrap">
          <motion.h1
            className="flex flex-nowrap items-center justify-center gap-[0.22em] whitespace-nowrap text-[clamp(1.42rem,6.2vw,6.2rem)] leading-none"
            initial={{ opacity: 0, scale: 0.72, y: 26, filter: 'blur(12px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Chandrani loves Risab"
          >
            <span className="grand-title" aria-hidden="true">
              CHANDRANI
            </span>
            <span
              className="heart-beat inline-block text-[0.62em] leading-none"
              style={{ WebkitTextFillColor: '#ff5a8f', color: '#ff5a8f' }}
              aria-hidden="true"
            >
              ❤️
            </span>
            <span className="grand-title" aria-hidden="true">
              RISAB
            </span>
          </motion.h1>

          {stage >= 4 && (
            <motion.p
              className="finale-newyear"
              initial={{ opacity: 0, y: 18, scale: 1.08 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              HAPPY NEW YEAR 2027
            </motion.p>
          )}

          {stage >= 5 && (
            <motion.p
              className="finale-love"
              initial={{ opacity: 0, scale: 0.84, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            >
              I LOVE YOU, CHENU.
            </motion.p>
          )}

          {stage >= 6 && (
            <motion.div
              className="finale-cta"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
            >
              <button type="button" className="btn-primary pointer-events-auto !px-6 !py-3.5" onClick={onContinue} data-testid="finale-continue">
                One last thing... <span aria-hidden="true">→</span>
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
