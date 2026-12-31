import { AnimatePresence, motion } from 'framer-motion';

const fadeUp = {
  initial: { opacity: 0, y: 18, filter: 'blur(8px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(6px)' },
  transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
};

/**
 * DOM layer for the date night. The pier, the two figures walking hand in
 * hand and the fireworks live in the WebGL scene underneath.
 */
export default function DateOverlay({ stage, onStart, onContinue }) {
  return (
    <div className="scene-layer">
      <div className="flex w-full max-w-3xl flex-col items-center text-center">
        <AnimatePresence mode="wait">
          {stage <= 1 && (
            <motion.div key={`date-${stage}`} className="flex flex-col items-center" {...fadeUp}>
              <p className="kicker text-shadow-strong">
                A date with me <span className="mx-1.5 opacity-50">·</span> New Year&apos;s Eve
              </p>
              {stage === 0 ? (
                <>
                  <h1 className="mt-2 font-display text-[clamp(2rem,5.4vw,4rem)] font-semibold leading-[1.02] title-gradient text-shadow-strong">
                    Chenu, come on a date with me...
                  </h1>
                  <p className="mx-auto mt-3 max-w-2xl text-balance font-display text-[clamp(1.02rem,2.3vw,1.42rem)] italic leading-relaxed text-[#ffe9e3]/90 text-shadow-strong">
                    Just the two of us, a quiet walk by the water, warm lights above us, and something special waiting in the sky.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="mt-2 font-display text-[clamp(2rem,5.4vw,4rem)] font-semibold leading-[1.02] title-gradient text-shadow-strong">
                    Walk with me, my love...
                  </h1>
                  <p className="mx-auto mt-3 max-w-2xl text-balance font-display text-[clamp(1.02rem,2.3vw,1.42rem)] italic leading-relaxed text-[#ffe9e3]/90 text-shadow-strong">
                    Hold my hand and don&apos;t let go. The best view is just ahead, right at the end of this pier.
                  </p>
                </>
              )}
            </motion.div>
          )}

          {stage === 2 && (
            <motion.div key="date-here" className="flex flex-col items-center" {...fadeUp}>
              <p className="kicker text-shadow-strong">
                Our spot <span className="mx-1.5 opacity-50">·</span> By the sea
              </p>
              <h1 className="mt-2 font-display text-[clamp(2rem,5.4vw,4rem)] font-semibold leading-[1.02] title-gradient text-shadow-strong">
                We&apos;re here...
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-balance font-display text-[clamp(1.02rem,2.3vw,1.42rem)] italic leading-relaxed text-[#ffe9e3]/90 text-shadow-strong">
                Stay close. Now look up, Chenu...
              </p>
            </motion.div>
          )}

          {stage >= 3 && (
            <motion.div key="date-fireworks" className="flex flex-col items-center" {...fadeUp}>
              <p className="kicker text-shadow-strong">
                Happy New Year, Chenu
              </p>
              <h1 className="mt-2 text-balance font-script text-[clamp(2rem,6.4vw,4.8rem)] leading-[1.08] script-gradient drop-shadow-[0_12px_40px_rgba(255,80,145,0.38)]">
                Our first fireworks together <span aria-hidden="true">❤</span>
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-balance font-display text-[clamp(1.02rem,2.3vw,1.42rem)] italic leading-relaxed text-[#ffe9e3]/90 text-shadow-strong">
                Every burst in that sky is a wish for us. Let&apos;s fill 2027 with nights like this one.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="scene-controls">
        {stage === 0 && (
          <>
            <span className="glass-chip hidden sm:inline-flex">
              <span className="text-[#ffd08a]" aria-hidden="true">
                ✦
              </span>
              A little 3D walk, made only for us
            </span>
            <button type="button" className="btn-primary" onClick={onStart} data-testid="date-start">
              Take my hand <span aria-hidden="true">❤</span>
            </button>
          </>
        )}

        {stage === 1 && (
          <span className="glass-chip">
            <span className="text-[#ffd08a]" aria-hidden="true">
              ✦
            </span>
            Walking by the water, hand in hand...
          </span>
        )}

        {stage >= 4 && (
          <button type="button" className="btn-primary" onClick={onContinue} data-testid="date-continue">
            Continue to our forever <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </div>
  );
}
