import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHOTOS } from '../../lib/constants';

/**
 * Cinematic full-screen gallery for the selected memory.
 * Supports arrow keys, Escape, swipe-free large buttons and focus on open.
 */
export default function Lightbox({ index, onClose, onChange }) {
  const open = index !== null && index !== undefined;
  const closeRef = useRef(null);

  const goPrev = useCallback(() => {
    if (!open) return;
    onChange((index - 1 + PHOTOS.length) % PHOTOS.length);
  }, [index, onChange, open]);

  const goNext = useCallback(() => {
    if (!open) return;
    onChange((index + 1) % PHOTOS.length);
  }, [index, onChange, open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') goPrev();
      else if (event.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    const previousFocus = document.activeElement;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus?.(), 60);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
    };
  }, [open, onClose, goPrev, goNext]);

  const photo = open ? PHOTOS[index] : null;

  return (
    <AnimatePresence>
      {open && photo && (
        <motion.div
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#03010c]/92 px-4 py-5 sm:px-10 sm:py-8"
          style={{ WebkitBackdropFilter: 'blur(18px)', backdropFilter: 'blur(18px)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label={`Memory ${index + 1} of ${PHOTOS.length}: ${photo.caption}`}
          data-testid="lightbox"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(255, 120, 170, 0.14), transparent 48%), radial-gradient(circle at 15% 85%, rgba(120, 85, 255, 0.16), transparent 45%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex w-full max-w-5xl flex-1 flex-col items-center justify-center">
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="glass-panel absolute right-0 top-0 z-20 flex h-11 w-11 items-center justify-center rounded-full text-xl text-[#ffe6d8] transition-colors hover:text-white sm:-right-2 sm:-top-2"
              aria-label="Close memory"
              data-testid="lightbox-close"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>

            <div className="relative flex w-full items-center justify-center gap-2 sm:gap-5">
              <button
                type="button"
                onClick={goPrev}
                className="glass-panel flex h-11 w-11 flex-none items-center justify-center rounded-full text-[#ffe6d8] transition-colors hover:text-white sm:h-12 sm:w-12"
                aria-label="Previous memory"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m14.5 5.5-6.5 6.5 6.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <div className="relative min-w-0 flex-1">
                <AnimatePresence mode="wait">
                  <motion.figure
                    key={index}
                    className="m-0 flex flex-col items-center"
                    initial={{ opacity: 0, scale: 0.94, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -8 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                  >
                    <div className="relative w-full max-w-[min(100%,56rem)] rounded-[1.1rem] bg-gradient-to-br from-[#ffe4c0]/90 via-[#ff9fba]/80 to-[#c78d5c]/90 p-[2px] shadow-[0_30px_90px_rgba(0,0,0,0.65),0_0_60px_rgba(255,90,145,0.2)]">
                      <div className="overflow-hidden rounded-[1rem] bg-[#07030f]">
                        <img
                          src={photo.src}
                          alt={photo.caption}
                          className="mx-auto block max-h-[52dvh] w-auto max-w-full object-contain sm:max-h-[60dvh]"
                          draggable="false"
                        />
                      </div>
                    </div>
                    <figcaption className="mt-5 max-w-2xl text-center">
                      <p className="font-display text-[clamp(1.3rem,3.6vw,2.1rem)] italic leading-snug text-[#fff0e6]">
                        {photo.caption}
                      </p>
                      <p className="mt-2 font-cinzel text-[0.62rem] uppercase tracking-[0.32em] text-[#ffd0b2]/65">
                        Memory {String(index + 1).padStart(2, '0')} / {String(PHOTOS.length).padStart(2, '0')}
                      </p>
                    </figcaption>
                  </motion.figure>
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="glass-panel flex h-11 w-11 flex-none items-center justify-center rounded-full text-[#ffe6d8] transition-colors hover:text-white sm:h-12 sm:w-12"
                aria-label="Next memory"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m9.5 5.5 6.5 6.5-6.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
