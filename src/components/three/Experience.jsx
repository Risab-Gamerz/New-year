import { Suspense, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import Backdrop from './Backdrop';
import Opening3D from './scenes/Opening3D';
import Story3D from './scenes/Story3D';
import Memories3D from './scenes/Memories3D';
import Music3D from './scenes/Music3D';
import Letter3D from './scenes/Letter3D';
import Finale3D from './scenes/Finale3D';
import Secret3D from './scenes/Secret3D';
import Date3D, { DATE_WALK_START_Z, DATE_WALK_END_Z } from './scenes/Date3D';

function CameraRig({ phase, storyChapter, finaleStage, dateStage, dateRef, reduced }) {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compactFinale = aspect < 0.8 || size.width < 640;
  const compactMemories = size.width < 900 || aspect < 0.9;
  const compactLetter = size.width < 900 || aspect < 0.9;
  const compactDate = aspect < 0.85 || size.width < 720;
  const wideMusic =
    size.width >= 1280 ||
    (size.width >= 1000 && aspect >= 1.45) ||
    (size.width >= 640 && aspect >= 1.4 && size.height <= 560);

  const desired = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useRef(new THREE.Vector3(0, 0, 0));
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    let px = 0;
    let py = 0;
    let pz = 10;
    let lx = 0;
    let ly = 0;
    let lz = 0;
    let parallax = 0.12;

    if (phase === 'story') {
      px = 0;
      py = 0;
      pz = 10;
    } else if (phase === 'memories') {
      px = 0;
      py = 0;
      pz = compactMemories ? 11.8 : aspect < 1.55 ? 10.6 : 9.2;
    } else if (phase === 'music') {
      px = 0;
      py = 0.05;
      pz = wideMusic ? 8.8 : 9.5;
      ly = 0.05;
    } else if (phase === 'letter') {
      px = 0;
      py = 0.02;
      pz = compactLetter ? 6.7 : 6.6;
      ly = 0.02;
      parallax = 0.05;
    } else if (phase === 'date') {
      const progress = dateRef?.current?.progress ?? 0;
      const ease = progress * progress * (3 - 2 * progress);
      const coupleZ = THREE.MathUtils.lerp(DATE_WALK_START_Z, DATE_WALK_END_Z, ease);
      if (dateStage === 0) {
        // Stand on the sea side, facing the couple with the lit pier behind them.
        px = compactDate ? 0.2 : 0.5;
        py = 1.26;
        pz = DATE_WALK_START_Z - (compactDate ? 4.3 : 3.6);
        lx = 0;
        ly = 1.0;
        lz = DATE_WALK_START_Z;
        parallax = 0.05;
      } else if (dateStage === 1) {
        // Retreat in front of them so their faces stay in view while they walk.
        px = compactDate ? 0.2 : 0.5;
        py = 1.3;
        pz = coupleZ - (compactDate ? 4.3 : 3.6);
        lx = 0;
        ly = 1.0;
        lz = coupleZ;
        parallax = 0.04;
      } else {
        // Glide behind them and look out to the sea and the fireworks.
        px = compactDate ? 0.3 : 1.6;
        py = compactDate ? 2.15 : 2.1;
        pz = coupleZ + 5.8;
        lx = compactDate ? 0.1 : 0.5;
        ly = 1.9;
        lz = -32;
        parallax = 0.1;
      }
    } else if (phase === 'finale') {
      px = 0;
      py = compactFinale ? 0.42 : 0.45;
      ly = py;
      if (compactFinale) pz = finaleStage >= 2 ? 10.0 : finaleStage === 1 ? 10.8 : 12.6;
      else pz = finaleStage >= 2 ? 9.6 : finaleStage === 1 ? 10.2 : 11.8;
      parallax = 0.14;
    } else if (phase === 'secret') {
      px = 0;
      py = 0.15;
      pz = 10;
      ly = 0.15;
      parallax = 0.1;
    } else {
      // loading + intro
      px = 0;
      py = 0.15;
      pz = 10;
      ly = 0.15;
      parallax = 0.08;
    }

    const pointer = state.pointer;
    const pxOff = reduced || size.width < 768 ? 0 : pointer.x * parallax;
    const pyOff = reduced || size.width < 768 ? 0 : pointer.y * parallax * 0.45;
    desired.set(px + pxOff, py + pyOff, pz);
    lookTarget.set(lx, ly, lz);

    const posK = reduced ? 1 : 1 - Math.exp(-dt * 1.55);
    const lookK = reduced ? 1 : 1 - Math.exp(-dt * 2.2);
    camera.position.lerp(desired, posK);
    lookAt.current.lerp(lookTarget, lookK);
    camera.lookAt(lookAt.current);
  });

  return null;
}

export default function Experience({
  phase,
  config,
  storyChapter,
  finaleStage,
  dateStage,
  onDateArrived,
  openingStep,
  reduced,
  audioLevelsRef,
  audioPlaying,
  letterSignal,
  onStarSelect,
  onHeartPoke,
  onOpenPhoto,
  onEnvelopeOpened,
  onDecline,
  compact,
}) {
  const interactiveStars = phase !== 'intro' && phase !== 'loading';
  const dateRef = useRef({ progress: 0 });

  return (
    <>
      <color attach="background" args={['#03010c']} />
      <CameraRig
        phase={phase}
        storyChapter={storyChapter}
        finaleStage={finaleStage}
        dateStage={dateStage}
        dateRef={dateRef}
        reduced={reduced}
      />
      <Backdrop
        phase={phase}
        config={config}
        onStarSelect={onStarSelect}
        reduced={reduced}
        interactive={interactiveStars}
      />

      <Suspense fallback={null}>
        {(phase === 'intro' || phase === 'loading') && (
          <Opening3D step={openingStep} reduced={reduced} onHeartPoke={onHeartPoke} />
        )}

        {phase === 'story' && <Story3D chapter={storyChapter} reduced={reduced} config={config} />}

        {phase === 'memories' && <Memories3D reduced={reduced} onOpenPhoto={onOpenPhoto} />}

        {phase === 'music' && (
          <Music3D levelsRef={audioLevelsRef} reduced={reduced} low={!config.bloom} playing={audioPlaying} />
        )}

        {phase === 'letter' && <Letter3D openSignal={letterSignal} onOpened={onEnvelopeOpened} reduced={reduced} />}

        {phase === 'date' && (
          <Date3D
            stage={dateStage}
            config={config}
            reduced={reduced}
            dateRef={dateRef}
            onArrived={onDateArrived}
          />
        )}

        {phase === 'finale' && (
          <Finale3D stage={finaleStage} config={config} reduced={reduced} onHeartPoke={onHeartPoke} />
        )}

        {phase === 'secret' && <Secret3D reduced={reduced} onHeartPoke={onHeartPoke} compact={compact} />}
      </Suspense>

      {config.bloom ? (
        <EffectComposer multisampling={0}>
          <Bloom
            // Real photos are bright, so the gallery gets a much lighter bloom
            // to keep faces crisp and true to colour.
            intensity={phase === 'memories' ? 0.2 : 0.68}
            luminanceThreshold={phase === 'memories' ? 0.62 : 0.3}
            luminanceSmoothing={0.35}
            mipmapBlur
            radius={0.62}
          />
          <Vignette eskil={false} offset={0.2} darkness={0.74} />
        </EffectComposer>
      ) : null}

      <PerformanceMonitor flipflops={3} onDecline={onDecline} />
    </>
  );
}
