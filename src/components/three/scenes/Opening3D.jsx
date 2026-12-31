import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import GlowingHeart from '../GlowingHeart';
import { SparkBurst } from '../particles';
import { getGlowTexture } from '../../../three/textures';

const ORB_GOLD = '#ffbf73';
const ORB_ROSE = '#ff7fae';

function Orb({ orbRef, color, label }) {
  const glow = getGlowTexture();
  const matRef = useRef(null);
  return (
    <group ref={orbRef}>
      <sprite ref={(node) => { if (node) matRef.current = node.material; }} scale={[1.5, 1.5, 1]} raycast={() => null} renderOrder={4}>
        <spriteMaterial
          map={glow}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <mesh raycast={() => null}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshBasicMaterial color="#fff6ee" transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh raycast={() => null}>
        <ringGeometry args={[0.2, 0.222, 56]} />
        <meshBasicMaterial color={label === 'R' ? ORB_GOLD : ORB_ROSE} transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh rotation={[0.6, 0.4, 0]} raycast={() => null}>
        <ringGeometry args={[0.3, 0.312, 56]} />
        <meshBasicMaterial color="#ffe4cc" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Opening scene: two glowing particles drift toward each other and gather
 * around a floating, interactive heart.
 */
export default function Opening3D({ step, reduced, onHeartPoke }) {
  const { size } = useThree();
  const compact = size.width < 768 || size.width / Math.max(1, size.height) < 0.9;

  const orbA = useRef(null);
  const orbB = useRef(null);
  const heartWrap = useRef(null);
  const opacityRef = useRef(0);
  const opacityB = useRef(0);

  const sxStart = compact ? 1.15 : 2.95;
  const sxGather = compact ? 0.82 : 0.98;
  const heartPos = compact ? [0, 1.46, 0.6] : [0, 1.38, 0.55];

  const targets = useMemo(() => {
    const startA = new THREE.Vector3(-sxStart, 1.42, 0.35);
    const startB = new THREE.Vector3(sxStart, 0.5, 0.15);
    const gatherA = new THREE.Vector3(-sxGather, 1.26, 0.9);
    const gatherB = new THREE.Vector3(sxGather, 1.16, 0.9);
    return { startA, startB, gatherA, gatherB };
  }, [sxStart, sxGather]);

  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const a = orbA.current;
    const b = orbB.current;
    const wrap = heartWrap.current;
    const t = state.clock.elapsedTime;

    if (a && b) {
      const gather = step >= 4;
      tmpA.copy(gather ? targets.gatherA : targets.startA);
      tmpB.copy(gather ? targets.gatherB : targets.startB);
      if (!reduced) {
        tmpA.y += Math.sin(t * 1.25) * 0.07;
        tmpA.x += Math.sin(t * 0.7) * 0.04;
        tmpB.y += Math.sin(t * 1.25 + 1.9) * 0.07;
        tmpB.x += Math.sin(t * 0.7 + 2.2) * 0.04;
      }
      const k = reduced ? 1 : 1 - Math.exp(-delta * (gather ? 1.15 : 0.85));
      a.position.lerp(tmpA, k);
      b.position.lerp(tmpB, k);
      if (step >= 2 && !a.userData.placed) {
        // Place both particles before they fade in, so they do not fly in from the origin.
        a.position.copy(targets.startA);
        b.position.copy(targets.startB);
        a.userData.placed = true;
        b.userData.placed = true;
      }
    }

    const visible = step >= 2 ? 1 : 0;
    const targetOpacity = step >= 4 ? 1 : visible;
    opacityRef.current = THREE.MathUtils.damp(opacityRef.current, targetOpacity, 3.2, delta);
    opacityB.current = THREE.MathUtils.damp(opacityB.current, targetOpacity, 3.2, delta);

    if (a && b) {
      [a, b].forEach((orb, index) => {
        orb.traverse((child) => {
          if (child.material && child.material.transparent) {
            child.material.opacity = index === 0 ? opacityRef.current : opacityB.current;
          }
        });
        if (!reduced) orb.rotation.z = t * (index === 0 ? 0.35 : -0.3);
      });
    }

    if (wrap) {
      const target = step >= 5 ? 1 : step >= 4 ? 0.72 : 0.0001;
      const k = reduced ? 1 : 1 - Math.exp(-delta * 3.2);
      const next = THREE.MathUtils.damp(wrap.scale.x, target, reduced ? 25 : 3.2, delta);
      wrap.scale.setScalar(next);
      wrap.visible = next > 0.01;
    }
  });

  const heartScale = compact ? 0.64 : 0.84;

  return (
    <group>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 2.5, 4]} intensity={compact ? 22 : 34} color="#ffb6c8" distance={20} decay={2} />
      <pointLight position={[-4, 1, 3]} intensity={14} color="#ffbe7c" distance={18} decay={2} />
      <pointLight position={[4, -1, 2]} intensity={12} color="#b98cff" distance={18} decay={2} />

      <Orb orbRef={orbA} color={ORB_GOLD} label="R" />
      <Orb orbRef={orbB} color={ORB_ROSE} label="C" />

      <group ref={heartWrap} position={heartPos} scale={0.0001}>
        <GlowingHeart
          position={[0, 0, 0]}
          scale={heartScale}
          interactive={step >= 5}
          onPoke={onHeartPoke}
          reduced={reduced}
          glow={1.05}
          sparkCount={90}
        />
      </group>

      {/* A gentle golden welcome when the heart appears */}
      <SparkBurst
        origin={[0, heartPos[1], heartPos[2] + 0.3]}
        trigger={step >= 5 ? 1 : 0}
        count={compact ? 70 : 120}
        colorA="#ffd27a"
        colorB="#ff8fb3"
        speed={compact ? 2.6 : 3.5}
        size={2.0}
        life={2.2}
        gravity={0.35}
      />
    </group>
  );
}
