import { motion } from 'framer-motion';

function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="ml-0.5 h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <path d="M7 4.8c0-.9 1-1.5 1.8-1L19 10.9c.8.5.8 1.7 0 2.2L8.8 20.2c-.8.5-1.8-.1-1.8-1V4.8Z" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.2" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2" />
    </svg>
  );
}

/**
 * "Our song" overlay. The responsive layout is driven by .music-overlay in
 * index.css so it also works on short landscape phones.
 */
export default function MusicOverlay({ audio, onContinue }) {
  const { playing, error, toggle, retry } = audio;

  return (
    <div className="music-overlay">
      <motion.div
        className="music-content"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="kicker text-shadow-strong">Our Song</p>
        <h1 className="music-title title-gradient text-shadow-strong">Perfect</h1>
        <p className="music-artist">Ed Sheeran</p>
        <p className="music-copy text-shadow-strong">
          Some songs just sound like us. Press play, and let this one hold us for a while.
        </p>

        <div className="music-cta">
          <button
            type="button"
            className="btn-primary"
            onClick={error ? retry : toggle}
            aria-pressed={error ? undefined : playing}
            data-testid="music-scene-toggle"
          >
            {playing ? <PauseGlyph /> : <PlayGlyph />}
            {error ? 'Try again' : playing ? 'Pause our song' : 'Play our song'}
          </button>
          <button type="button" className="btn-quiet" onClick={onContinue} data-testid="music-continue">
            Next: The letter <span aria-hidden="true">→</span>
          </button>
        </div>

        <p className="music-hint">
          {error ? 'Add your own perfect.mp3 to hear the song.' : 'Use the floating player to set the volume.'}
        </p>
      </motion.div>
    </div>
  );
}
