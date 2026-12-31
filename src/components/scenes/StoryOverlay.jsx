import { AnimatePresence, motion } from 'framer-motion';
import { CHAPTERS } from '../../lib/constants';

/**
 * DOM layer for the story timeline. The stars, golden thread and 3D names
 * live in the WebGL scene underneath.
 */
export default function StoryOverlay({ chapter, onChapterChange, onContinue }) {
  const active = CHAPTERS[chapter];
  const titleText = chapter === 0 ? 'Our First Conversation' : 'The Day We Became Us';
  const showHeartInTitle = chapter === 1;

  return (
    <div className="scene-layer">
      <div className="flex w-full max-w-3xl flex-col items-center text-center">
        <div className="pointer-events-auto mb-4 flex items-center gap-1.5 sm:mb-5 sm:gap-3" role="tablist" aria-label="Story chapters">
          {CHAPTERS.map((item, index) => (
            <div key={item.date} className="flex items-center gap-1.5 sm:gap-3">
              {index === 1 && (
                <span className="h-px w-5 bg-gradient-to-r from-[#ffd08a]/70 to-[#ff8fb2]/70 sm:w-10" aria-hidden="true" />
              )}
              <button
                type="button"
                role="tab"
                aria-selected={chapter === index}
                data-active={chapter === index}
                onClick={() => onChapterChange(index)}
                className="timeline-pill"
              >
                <span className="inline-block h-1 w-1 rounded-full bg-current opacity-70" aria-hidden="true" />
                {item.date}
              </button>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={chapter}
            className="flex max-w-3xl flex-col items-center"
            initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            role="tabpanel"
            aria-label={`${active.kicker}: ${active.title}`}
          >
            <p className="kicker text-shadow-strong">
              {active.kicker} <span className="mx-1.5 opacity-50">·</span> {active.date}
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,5.4vw,4rem)] font-semibold leading-[1.02] title-gradient text-shadow-strong">
              {titleText}
              {showHeartInTitle && (
                <span
                  className="heart-beat ml-2 inline-block align-middle text-[0.68em] leading-none"
                  style={{ WebkitTextFillColor: '#ff6f9f', color: '#ff6f9f' }}
                  aria-hidden="true"
                >
                  ❤️
                </span>
              )}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-balance font-display text-[clamp(1.02rem,2.3vw,1.42rem)] italic leading-relaxed text-[#ffe9e3]/90 text-shadow-strong">
              {active.text}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="scene-controls">
        <span className="glass-chip hidden sm:inline-flex">
          <span className="text-[#ffd08a]" aria-hidden="true">
            ✦
          </span>
          Tap a glowing star for a hidden message
        </span>

        {chapter === 0 ? (
          <button type="button" className="btn-primary" onClick={() => onChapterChange(1)} data-testid="story-next">
            Next: 1 July <span aria-hidden="true">→</span>
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={onContinue} data-testid="story-continue">
            Continue to our memories <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </div>
  );
}
