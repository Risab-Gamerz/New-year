import { motion } from 'framer-motion';

/**
 * DOM layer for the floating 3D gallery. The photo frames themselves are
 * rendered in WebGL; this layer holds the title and the next-step button.
 */
export default function MemoriesOverlay({ onContinue }) {
  return (
    <div className="scene-layer">
      <motion.div
        className="flex w-full max-w-2xl flex-col items-center text-center"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="kicker text-shadow-strong">Our Memories</p>
        <h1 className="mt-1.5 font-display text-[clamp(1.6rem,4.4vw,3.6rem)] font-semibold leading-[1.05] title-gradient text-shadow-strong">
          Every picture, a piece of us
        </h1>
        <p className="mt-2 max-w-lg text-[0.78rem] leading-relaxed text-[#ffe4dc]/75 sm:text-sm">
          Six little pieces of forever. Tap a frame to open its memory.
        </p>
      </motion.div>

      <div className="scene-controls">
        <span className="glass-chip sm:hidden">Tap a frame to open it</span>
        <button type="button" className="btn-primary" onClick={onContinue} data-testid="memories-continue">
          Next: Our song <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
