import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import Experience from './components/three/Experience';
import LoadingScreen from './components/ui/LoadingScreen';
import TransitionVeil from './components/ui/TransitionVeil';
import TopBar from './components/ui/TopBar';
import MusicPlayer from './components/ui/MusicPlayer';
import Lightbox from './components/ui/Lightbox';
import ErrorBoundary from './components/ui/ErrorBoundary';
import Fallback2D from './components/ui/Fallback2D';

import OpeningOverlay from './components/scenes/OpeningOverlay';
import StoryOverlay from './components/scenes/StoryOverlay';
import MemoriesOverlay from './components/scenes/MemoriesOverlay';
import MusicOverlay from './components/scenes/MusicOverlay';
import LetterOverlay from './components/scenes/LetterOverlay';
import DateOverlay from './components/scenes/DateOverlay';
import FinaleOverlay from './components/scenes/FinaleOverlay';
import SecretOverlay from './components/scenes/SecretOverlay';

import { HEART_POKE_LINES } from './lib/constants';
import { hasWebGL, usePrefersReducedMotion } from './lib/hooks';
import { getInitialQuality, nextLowerQuality, QUALITY_PRESETS } from './lib/quality';
import { useAudio } from './lib/useAudio';
import { useUniversePreload } from './lib/usePreload';

const TOPBAR_PHASES = ['story', 'memories', 'music', 'letter', 'date'];
const PLAYER_PHASES = ['story', 'memories', 'music', 'letter', 'date'];

const FINALE_SCHEDULE_NORMAL = [
  [0, 0],
  [2100, 1],
  [4300, 2],
  [5050, 3],
  [7900, 4],
  [10900, 5],
  [13700, 6],
];
const FINALE_SCHEDULE_REDUCED = [
  [0, 0],
  [1300, 1],
  [2800, 2],
  [3500, 3],
  [5700, 4],
  [8000, 5],
  [9900, 6],
];

const sceneFade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.5, ease: 'easeOut' },
};

export default function App() {
  const reduced = usePrefersReducedMotion();
  const [quality, setQuality] = useState(getInitialQuality);
  const config = QUALITY_PRESETS[quality];

  const [phase, setPhase] = useState('loading');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const [storyChapter, setStoryChapter] = useState(0);
  const [finaleStage, setFinaleStage] = useState(0);
  const [dateStage, setDateStage] = useState(0);
  const [openingStep, setOpeningStep] = useState(0);
  const [openingRun, setOpeningRun] = useState(0);
  const [veil, setVeil] = useState(false);
  const [letterOpened, setLetterOpened] = useState(false);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [letterSignal, setLetterSignal] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [toast, setToast] = useState(null);

  const [webglOk] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (new URLSearchParams(window.location.search).has('fallback')) return false;
    return hasWebGL();
  });
  const [glFailed, setGlFailed] = useState(false);
  const useFallback = !webglOk || glFailed;

  const audio = useAudio();
  const audioPlay = audio.play;
  const audioPause = audio.pause;
  const toastCounter = useRef(0);
  const pokeLineRef = useRef(0);
  const transitioning = useRef(false);
  const transitionTimers = useRef([]);
  const lastQualityDrop = useRef(0);

  // Loading: real progress, then fade into the opening.
  const handlePreloaded = useCallback(() => {
    setPhase('intro');
  }, []);
  const progress = useUniversePreload(handlePreloaded, reduced);

  useEffect(
    () => () => {
      transitionTimers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const showToast = useCallback((text) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, text });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const transitionTo = useCallback(
    (next, options = {}) => {
      if (transitioning.current) return;
      if (next === phaseRef.current && !options.force) return;

      const apply = () => {
        setPhase(next);
        setLightboxIndex(null);
        setToast(null);
        setStoryChapter(0);
        if (next === 'finale') setFinaleStage(0);
        if (next === 'date') setDateStage(0);
        if (next === 'letter') {
          setLetterOpened(false);
          setEnvelopeOpened(false);
          setLetterSignal(0);
        } else {
          setLetterOpened(false);
          setEnvelopeOpened(false);
        }
        if (next === 'intro') {
          setOpeningStep(0);
          setOpeningRun((value) => value + 1);
        }
      };

      if (reduced) {
        apply();
        return;
      }

      transitioning.current = true;
      setVeil(true);
      transitionTimers.current.forEach((id) => window.clearTimeout(id));
      transitionTimers.current = [
        window.setTimeout(apply, 600),
        window.setTimeout(() => {
          setVeil(false);
          transitioning.current = false;
        }, 1150),
      ];
    },
    [reduced],
  );

  // Finale choreography: approach the heart, open it, reveal the words.
  useEffect(() => {
    if (phase !== 'finale') {
      setFinaleStage(0);
      return undefined;
    }
    const schedule = reduced ? FINALE_SCHEDULE_REDUCED : FINALE_SCHEDULE_NORMAL;
    setFinaleStage(0);
    const timers = schedule
      .slice(1)
      .map(([ms, stage]) =>
        window.setTimeout(() => setFinaleStage((current) => Math.max(current, stage)), ms),
      );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [phase, reduced]);

  // Date night: arrive at the pier, let the fireworks start, then show the words.
  // Keep the timers alive when the stage moves from 2 to 3 so stage 4 still arrives.
  const dateArrived = dateStage >= 2;
  useEffect(() => {
    if (phase !== 'date' || !dateArrived) return undefined;
    const timers = [
      window.setTimeout(() => setDateStage((current) => Math.max(current, 3)), reduced ? 700 : 1700),
      window.setTimeout(() => setDateStage((current) => Math.max(current, 4)), reduced ? 1500 : 4200),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [phase, dateArrived, reduced]);

  const handleDateStart = useCallback(() => setDateStage((current) => Math.max(current, 1)), []);
  const handleDateArrived = useCallback(() => setDateStage((current) => (current < 2 ? 2 : current)), []);

  const handleHeartPoke = useCallback(() => {
    const line = HEART_POKE_LINES[pokeLineRef.current % HEART_POKE_LINES.length];
    pokeLineRef.current += 1;
    showToast(line);
  }, [showToast]);

  const handleStarSelect = useCallback(
    (message) => {
      showToast(message);
    },
    [showToast],
  );

  const handleEnvelopeOpened = useCallback(() => {
    setEnvelopeOpened(true);
    setLetterOpened(true);
  }, []);

  const handleRequestOpen = useCallback(() => {
    if (envelopeOpened) setLetterOpened(true);
    else setLetterSignal((value) => value + 1);
  }, [envelopeOpened]);

  const handleCloseLetter = useCallback(() => {
    setLetterOpened(false);
  }, []);

  const handleReplay = useCallback(() => {
    audioPause();
    transitionTo('intro', { force: true });
  }, [audioPause, transitionTo]);

  const handleLightboxClose = useCallback(() => setLightboxIndex(null), []);

  const handleDecline = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    const now = performance.now();
    if (now - lastQualityDrop.current < 9000) return;
    lastQualityDrop.current = now;
    setQuality((current) => nextLowerQuality(current));
  }, []);

  // "ENTER OUR LITTLE UNIVERSE" is a real click, so it can start the song
  // right away (the intro promises "Best with sound on").
  const enterUniverse = useCallback(() => {
    audioPlay();
    transitionTo('story');
  }, [audioPlay, transitionTo]);
  const goToMemories = useCallback(() => transitionTo('memories'), [transitionTo]);
  const goToMusic = useCallback(() => transitionTo('music'), [transitionTo]);
  const goToLetter = useCallback(() => transitionTo('letter'), [transitionTo]);
  const goToDate = useCallback(() => transitionTo('date'), [transitionTo]);
  const goToFinale = useCallback(() => transitionTo('finale'), [transitionTo]);
  const goToSecret = useCallback(() => transitionTo('secret'), [transitionTo]);
  const handleNavigate = useCallback(
    (id) => {
      if (id === 'finale') audioPause();
      transitionTo(id);
    },
    [audioPause, transitionTo],
  );

  const openingKey = useMemo(() => `intro-${openingRun}`, [openingRun]);

  if (useFallback) {
    return (
      <MotionConfig reducedMotion="user">
        <Fallback2D audio={audio} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 overflow-hidden bg-[#03010c] text-[#f9f0ff]">
        {/* Real-time 3D universe */}
        <div className="absolute inset-0 z-0" data-testid="canvas-wrap">
          <ErrorBoundary
            onError={() => setGlFailed(true)}
            fallback={<div className="absolute inset-0 bg-[#03010c]" />}
          >
            <Canvas
              dpr={config.dpr}
              camera={{ fov: 42, near: 0.1, far: 130, position: [0, 0.15, 10] }}
              gl={{
                antialias: quality !== 'low',
                alpha: false,
                powerPreference: 'high-performance',
                stencil: false,
              }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.0;
                gl.outputColorSpace = THREE.SRGBColorSpace;
              }}
              style={{ touchAction: 'manipulation' }}
            >
              <Experience
                phase={phase}
                config={config}
                quality={quality}
                storyChapter={storyChapter}
                finaleStage={finaleStage}
                dateStage={dateStage}
                onDateArrived={handleDateArrived}
                openingStep={openingStep}
                reduced={reduced}
                audioLevelsRef={audio.levelsRef}
                audioPlaying={audio.playing}
                letterSignal={letterSignal}
                onStarSelect={handleStarSelect}
                onHeartPoke={handleHeartPoke}
                onOpenPhoto={setLightboxIndex}
                onEnvelopeOpened={handleEnvelopeOpened}
                onDecline={handleDecline}
              />
            </Canvas>
          </ErrorBoundary>
        </div>

        <div className="cinematic-vignette" aria-hidden="true" />

        {/* Loading */}
        <AnimatePresence>{phase === 'loading' && <LoadingScreen progress={progress} />}</AnimatePresence>

        {/* Chapter navigation */}
        <AnimatePresence>
          {TOPBAR_PHASES.includes(phase) && <TopBar key="topbar" phase={phase} onNavigate={handleNavigate} />}
        </AnimatePresence>

        {/* Opening: the mystery */}
        <AnimatePresence>
          {phase === 'intro' && (
            <motion.div key={openingKey} {...sceneFade}>
              <OpeningOverlay
                runId={openingRun}
                reduced={reduced}
                onEnter={enterUniverse}
                onStepChange={setOpeningStep}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Story: where everything began */}
        <AnimatePresence>
          {phase === 'story' && (
            <motion.div key="story" {...sceneFade}>
              <StoryOverlay
                chapter={storyChapter}
                onChapterChange={setStoryChapter}
                onContinue={goToMemories}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Memories: floating photo gallery */}
        <AnimatePresence>
          {phase === 'memories' && (
            <motion.div key="memories" {...sceneFade}>
              <MemoriesOverlay onContinue={goToMusic} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Music: our song */}
        <AnimatePresence>
          {phase === 'music' && (
            <motion.div key="music" {...sceneFade}>
              <MusicOverlay audio={audio} onContinue={goToLetter} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Letter: envelope + handwritten letter */}
        {phase === 'letter' && (
          <LetterOverlay
            letterOpened={letterOpened}
            envelopeOpened={envelopeOpened}
            onRequestOpen={handleRequestOpen}
            onOpened={handleEnvelopeOpened}
            onClose={handleCloseLetter}
            onContinue={goToDate}
          />
        )}

        {/* Date night: a walk on the pier and fireworks over the sea */}
        <AnimatePresence>
          {phase === 'date' && (
            <motion.div key="date" {...sceneFade}>
              <DateOverlay stage={dateStage} onStart={handleDateStart} onContinue={goToFinale} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Grand finale */}
        <AnimatePresence>
          {phase === 'finale' && (
            <motion.div key="finale" {...sceneFade}>
              <FinaleOverlay stage={finaleStage} onContinue={goToSecret} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Secret final message */}
        <AnimatePresence>
          {phase === 'secret' && (
            <motion.div key="secret" {...sceneFade}>
              <SecretOverlay reduced={reduced} onReplay={handleReplay} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating music player */}
        <AnimatePresence>
          {PLAYER_PHASES.includes(phase) && <MusicPlayer key="player" audio={audio} />}
        </AnimatePresence>

        {/* Full-screen memory lightbox */}
        <Lightbox index={lightboxIndex} onClose={handleLightboxClose} onChange={setLightboxIndex} />

        {/* Hidden star messages and heart reactions */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              className="pointer-events-none fixed left-1/2 z-[60] w-[min(23rem,calc(100vw-2rem))] -translate-x-1/2"
              style={{ top: 'calc(env(safe-area-inset-top, 0px) + 3.9rem)' }}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              role="status"
              aria-live="polite"
              data-testid="toast"
            >
              <div className="glass-panel flex items-start gap-3 rounded-2xl px-4 py-3.5">
                <span className="heart-beat mt-0.5 flex-none text-base" aria-hidden="true">
                  ❤
                </span>
                <p className="font-display text-[1.02rem] italic leading-snug text-[#fff1e8]">{toast.text}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scene transition veil */}
        <AnimatePresence>{veil && <TransitionVeil key="veil" />}</AnimatePresence>
      </div>
    </MotionConfig>
  );
}
