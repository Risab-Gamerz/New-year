import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LETTER } from '../../lib/constants';

function SealIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" opacity="0.65" />
      <path
        d="M12 17.2c-3.4-2.3-5.2-4-5.2-6.1 0-1.4 1-2.4 2.3-2.4 1.1 0 2 .6 2.9 1.8.9-1.2 1.8-1.8 2.9-1.8 1.3 0 2.3 1 2.3 2.4 0 2.1-1.8 3.8-5.2 6.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Two states: the floating heading and hint over the 3D envelope, and the
 * full handwritten letter on warm paper once the envelope opens.
 */
export default function LetterOverlay({
  letterOpened,
  envelopeOpened,
  onRequestOpen,
  onOpened,
  onClose,
  onContinue,
}) {
  const scrollRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!letterOpened) return undefined;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus?.(), 80);
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [letterOpened, onClose]);

  return (
    <>
      {!letterOpened && (
        <div className="letter-shell">
          <motion.div
            className="flex w-full max-w-3xl flex-col items-center text-center"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="kicker text-shadow-strong">Sealed with love</p>
            <h1 className="mt-1 font-script text-[clamp(2.6rem,8vw,5.6rem)] leading-[1.02] script-gradient drop-shadow-[0_12px_40px_rgba(255,80,140,0.38)]">
              A letter for my Chenu...
            </h1>
          </motion.div>

          <motion.div
            className="scene-controls"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
          >
            <span className="glass-chip hidden sm:inline-flex">
              <span className="text-[#ffd08a]" aria-hidden="true">
                ✦
              </span>
              {envelopeOpened ? 'The envelope is open' : 'It is sealed with a heart, just for you'}
            </span>
            <button
              type="button"
              className="btn-primary !px-6 !py-3.5"
              onClick={onRequestOpen}
              data-testid="open-letter"
            >
              <SealIcon />
              {envelopeOpened ? 'Read the letter again' : 'Tap the envelope to open it'}
            </button>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {letterOpened && (
          <motion.div
            className="fixed inset-0 z-[75] flex items-center justify-center p-2.5 sm:p-6"
            style={{ background: 'rgba(3, 1, 10, 0.8)', WebkitBackdropFilter: 'blur(16px)', backdropFilter: 'blur(16px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label="A letter for Chenu from Risab"
            data-testid="letter-dialog"
          >
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at 50% 30%, rgba(255, 120, 170, 0.16), transparent 50%), radial-gradient(circle at 15% 85%, rgba(120, 85, 255, 0.16), transparent 45%)',
              }}
            />

            <motion.article
              className="letter-paper relative flex max-h-[93dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[1.35rem] sm:max-h-[90dvh]"
              initial={{ opacity: 0, y: 34, scale: 0.95, rotateX: 7 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, y: 22, scale: 0.97 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="letter-paper-frame pointer-events-none absolute inset-2.5 rounded-[1rem] sm:inset-3.5" aria-hidden="true" />

              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="letter-close absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full sm:right-6 sm:top-6"
                aria-label="Close the letter and look at the envelope"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>

              <div ref={scrollRef} className="letter-scroll relative z-10 flex-1 overflow-y-auto overscroll-contain px-6 pb-8 pt-10 sm:px-14 sm:pb-10 sm:pt-14">
                <motion.div
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: { opacity: 0 },
                    show: { opacity: 1, transition: { staggerChildren: 0.16, delayChildren: 0.28 } },
                  }}
                >
                  <motion.div
                    variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } }}
                    className="mb-6 flex items-center gap-3 text-[#a85a3d]"
                  >
                    <span className="h-px w-8 bg-[#b97958]/50" aria-hidden="true" />
                    <span className="font-cinzel text-[0.62rem] uppercase tracking-[0.32em]">From Risab, with all my heart</span>
                  </motion.div>

                  <motion.p
                    variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } }}
                    className="font-hand text-[clamp(2rem,4.4vw,2.6rem)] font-semibold leading-tight text-[#5a1f38]"
                  >
                    {LETTER.salutation}
                  </motion.p>

                  <div className="mt-4 flex flex-col gap-4 sm:gap-[1.15rem]">
                    {LETTER.body.map((paragraph, index) => {
                      const highlight = paragraph === 'Happy New Year 2027.';
                      return (
                        <motion.p
                          key={index}
                          variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } }}
                          className={`font-hand text-[clamp(1.24rem,2.7vw,1.52rem)] font-medium leading-[1.55] ${
                            highlight ? 'font-semibold text-[#a1224e]' : 'text-[#3c2230]'
                          }`}
                        >
                          {paragraph}
                        </motion.p>
                      );
                    })}
                  </div>

                  <motion.div
                    variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } }}
                    className="mt-7 flex flex-col items-start"
                  >
                    <p className="font-hand text-[clamp(1.24rem,2.7vw,1.52rem)] font-medium leading-snug text-[#3c2230]">
                      {LETTER.closing}
                    </p>
                    <p className="flex items-center gap-2 font-script text-[clamp(2.5rem,6vw,3.5rem)] leading-tight text-[#a1224e]">
                      Risab
                      <span className="heart-beat text-[0.72em] leading-none" aria-hidden="true">
                        ❤️
                      </span>
                    </p>
                  </motion.div>

                  <motion.div
                    variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.7 } } }}
                    className="mt-6 flex items-center justify-center gap-3 text-[#b06a4c]/60"
                    aria-hidden="true"
                  >
                    <span className="h-px w-14 bg-current" />
                    <span className="text-sm">✦</span>
                    <span className="h-px w-14 bg-current" />
                  </motion.div>
                </motion.div>
              </div>

              <div className="letter-footer relative z-10 flex flex-col items-center justify-center gap-2 px-4 py-3.5 sm:flex-row sm:gap-4 sm:py-4">
                <button type="button" className="btn-primary !px-6 !py-3" onClick={onContinue} data-testid="letter-continue">
                  Continue to the finale <span aria-hidden="true">→</span>
                </button>
                <button type="button" className="letter-link text-[0.64rem] font-semibold uppercase tracking-[0.2em]" onClick={onClose}>
                  Fold the letter
                </button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
