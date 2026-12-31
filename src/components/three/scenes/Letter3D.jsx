import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { createHeartGeometry } from '../../../three/heartGeometry';
import { getGlowTexture } from '../../../three/textures';
import { SparkBurst } from '../particles';

/**
 * A realistic floating envelope with a golden wax seal and a small heart.
 * Click it (or the on-screen hint) to open it and let the letter rise out.
 */
export default function Letter3D({ openSignal = 0, onOpened, reduced }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compact = size.width < 900 || aspect < 0.9;
  // Slightly smaller on shorter desktop windows so the envelope never touches the hint or title.
  const wideBase = aspect >= 1.5 ? 1.0 : 0.86;
  const scale = compact ? 0.64 : wideBase * (size.height < 740 ? 0.8 : 1);
  const baseY = compact ? 0.08 : -0.2;
  const baseRotY = compact ? -0.1 : -0.2;

  const groupRef = useRef(null);
  const flapRef = useRef(null);
  const paperRef = useRef(null);
  const sealRef = useRef(null);
  const hoverRef = useRef(false);
  const openedRef = useRef(false);
  const animatingRef = useRef(false);
  const onOpenedRef = useRef(onOpened);
  onOpenedRef.current = onOpened;
  const [burst, setBurst] = useState(0);

  const glow = useMemo(() => getGlowTexture(), []);
  const heartIconGeo = useMemo(() => createHeartGeometry('full'), []);
  const shapes = useMemo(() => {
    const bottom = new THREE.Shape();
    bottom.moveTo(-1.58, -1.04);
    bottom.lineTo(1.58, -1.04);
    bottom.lineTo(0, 0.2);
    bottom.closePath();

    const flap = new THREE.Shape();
    flap.moveTo(-1.6, 0);
    flap.lineTo(1.6, 0);
    flap.lineTo(0, -1.32);
    flap.closePath();

    const bottomGeo = new THREE.ShapeGeometry(bottom);
    const flapGeo = new THREE.ShapeGeometry(flap);
    const bottomEdges = new THREE.EdgesGeometry(bottomGeo);
    const flapEdges = new THREE.EdgesGeometry(flapGeo);
    return { bottomGeo, flapGeo, bottomEdges, flapEdges };
  }, []);

  useEffect(
    () => () => {
      heartIconGeo.dispose();
      shapes.bottomGeo.dispose();
      shapes.flapGeo.dispose();
      shapes.bottomEdges.dispose();
      shapes.flapEdges.dispose();
      if (hoverRef.current) document.body.style.cursor = '';
    },
    [heartIconGeo, shapes],
  );

  const startOpen = useCallback(() => {
    if (openedRef.current) return;
    const group = groupRef.current;
    const flap = flapRef.current;
    const paper = paperRef.current;
    const seal = sealRef.current;
    if (!group || !flap || !paper || !seal) return;

    openedRef.current = true;
    animatingRef.current = true;
    hoverRef.current = false;
    document.body.style.cursor = '';
    setBurst((value) => value + 1);

    if (reduced) {
      gsap.killTweensOf([group.rotation, group.position, group.scale, flap.rotation, seal.scale, paper.position, paper.scale]);
      flap.rotation.x = 2.72;
      seal.scale.setScalar(0.001);
      paper.scale.setScalar(1);
      paper.position.y = 0.78;
      group.position.y = baseY - 0.12;
      group.rotation.set(0.02, 0, 0);
      group.scale.setScalar(scale);
      animatingRef.current = false;
      onOpenedRef.current?.();
      return;
    }

    const tl = gsap.timeline({
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        animatingRef.current = false;
      },
    });
    tl.to(group.rotation, { x: 0.03, y: 0, z: 0, duration: 0.65, ease: 'power2.out' }, 0)
      .to(group.position, { y: baseY - 0.12, duration: 0.8, ease: 'power2.inOut' }, 0)
      .to(group.scale, { x: scale, y: scale, z: scale, duration: 0.6, ease: 'power2.out' }, 0)
      .to(seal.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.42, ease: 'back.in(2)' }, 0.06)
      .to(flap.rotation, { x: 2.72, duration: 1.05, ease: 'power2.inOut' }, 0.16)
      .to(paper.scale, { x: 1, y: 1, z: 1, duration: 0.72, ease: 'power2.out' }, 0.76)
      .to(paper.position, { y: 0.78, duration: 0.78, ease: 'power2.out' }, 0.76)
      .fromTo(paper.rotation, { z: 0.02 }, { z: -0.012, duration: 0.85, ease: 'power2.out' }, 0.76)
      .call(
        () => {
          onOpenedRef.current?.();
        },
        [],
        1.2,
      );
  }, [baseY, reduced, scale]);

  useEffect(() => {
    if (openSignal > 0) startOpen();
  }, [openSignal, startOpen]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group || animatingRef.current) return;
    const t = state.clock.elapsedTime;
    const pointer = state.pointer;

    if (openedRef.current) {
      // Once opened, let the envelope rest with a barely-there float.
      group.position.y = THREE.MathUtils.damp(group.position.y, baseY - 0.12 + (reduced ? 0 : Math.sin(t * 0.8) * 0.035), 4, delta);
      return;
    }

    const hovered = hoverRef.current;
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, 0.07 + (reduced ? 0 : pointer.y * 0.16), 5, delta);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, baseRotY + (reduced ? 0 : pointer.x * 0.32), 5, delta);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0.012, 5, delta);
    const targetY = baseY + (reduced ? 0 : Math.sin(t * 0.9) * 0.07) + (hovered ? 0.08 : 0) + (reduced ? 0 : pointer.y * 0.05);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 5, delta);
    const targetScale = scale * (hovered ? 1.035 : 1);
    const next = THREE.MathUtils.damp(group.scale.x, targetScale, 6, delta);
    group.scale.setScalar(next);
  });

  const handleOver = (event) => {
    if (openedRef.current) return;
    event.stopPropagation();
    if (!hoverRef.current) {
      hoverRef.current = true;
      document.body.style.cursor = 'pointer';
    }
  };
  const handleOut = () => {
    if (!hoverRef.current) return;
    hoverRef.current = false;
    document.body.style.cursor = '';
  };
  const handleClick = (event) => {
    if (openedRef.current) return;
    event.stopPropagation();
    startOpen();
  };

  return (
    <group>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2.5, 3.5, 5]} intensity={2.2} color="#ffd9c4" />
      <directionalLight position={[-4, 1.5, 3]} intensity={0.9} color="#ff7fa8" />
      <pointLight position={[0, 0.4, 3.4]} intensity={10} color="#ffcf9e" distance={10} decay={2} />

      {/* Soft glow behind the envelope */}
      <sprite position={[0, baseY + 0.05, 0.25]} scale={[compact ? 4.6 : 6.4, compact ? 4 : 5.2, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#ff4f93"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <group
        ref={groupRef}
        position={[0, baseY, 0.55]}
        rotation={[0.07, baseRotY, 0.012]}
        scale={0.001}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        {/* Shadow plane gives the envelope depth */}
        <mesh position={[0, -0.08, -0.1]} raycast={() => null}>
          <planeGeometry args={[3.8, 2.7]} />
          <meshBasicMaterial color="#010004" transparent opacity={0.42} depthWrite={false} />
        </mesh>

        {/* Envelope body */}
        <RoundedBox args={[3.2, 2.1, 0.1]} radius={0.075} smoothness={4}>
          <meshStandardMaterial color="#431127" emissive="#2c0818" emissiveIntensity={0.45} roughness={0.58} metalness={0.16} />
        </RoundedBox>

        {/* The letter inside (emerges when the flap opens) */}
        <group ref={paperRef} position={[0, 0, 0.062]} scale={0.001}>
          <RoundedBox args={[2.5, 1.65, 0.018]} radius={0.025} smoothness={3}>
            <meshStandardMaterial color="#fff1dc" emissive="#6a4a2a" emissiveIntensity={0.32} roughness={0.78} metalness={0.02} />
          </RoundedBox>
          <mesh geometry={heartIconGeo} position={[0, 0.48, 0.017]} scale={0.036} raycast={() => null}>
            <meshBasicMaterial color="#d42a61" toneMapped={false} />
          </mesh>
          {[0.25, 0.12, -0.01, -0.14, -0.27, -0.4].map((y, i) => (
            <mesh key={i} position={[0, y, 0.015]} raycast={() => null}>
              <planeGeometry args={[i === 5 ? 1.1 : 1.8, 0.014]} />
              <meshBasicMaterial color="#b77e5f" transparent opacity={0.55} />
            </mesh>
          ))}
        </group>

        {/* Bottom pocket triangle */}
        <mesh geometry={shapes.bottomGeo} position={[0, 0, 0.078]} raycast={() => null}>
          <meshStandardMaterial
            color="#6a1d43"
            emissive="#3b0e25"
            emissiveIntensity={0.4}
            roughness={0.46}
            metalness={0.18}
            side={THREE.DoubleSide}
          />
        </mesh>
        <lineSegments geometry={shapes.bottomEdges} position={[0, 0, 0.082]} raycast={() => null}>
          <lineBasicMaterial color="#ffd6a0" transparent opacity={0.55} />
        </lineSegments>

        {/* Top flap, hinged at the top edge */}
        <group ref={flapRef} position={[0, 1.05, 0.086]}>
          <mesh geometry={shapes.flapGeo}>
            <meshStandardMaterial
              color="#7d2550"
              emissive="#45112c"
              emissiveIntensity={0.42}
              roughness={0.4}
              metalness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
          <lineSegments geometry={shapes.flapEdges} position={[0, 0, 0.004]} raycast={() => null}>
            <lineBasicMaterial color="#ffd6a0" transparent opacity={0.62} />
          </lineSegments>
        </group>

        {/* Golden wax seal with a heart */}
        <group ref={sealRef} position={[0, 0.1, 0.13]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.06, 48]} />
            <meshStandardMaterial
              color="#d59a58"
              emissive="#6e3a12"
              emissiveIntensity={0.22}
              metalness={0.68}
              roughness={0.34}
            />
          </mesh>
          <mesh position={[0, 0, 0.04]} raycast={() => null}>
            <torusGeometry args={[0.295, 0.023, 10, 64]} />
            <meshBasicMaterial color="#f2c88f" />
          </mesh>
          <mesh geometry={heartIconGeo} position={[0, 0, 0.062]} scale={0.058} raycast={() => null}>
            <meshStandardMaterial color="#b51245" emissive="#d81e58" emissiveIntensity={0.45} roughness={0.34} metalness={0.14} />
          </mesh>
        </group>
      </group>

      <Sparkles
        count={compact ? 22 : 44}
        scale={compact ? [4.2, 3.2, 2] : [6.2, 4, 2.4]}
        position={[0, baseY + 0.15, 0.4]}
        size={compact ? 2.6 : 3.4}
        speed={reduced ? 0 : 0.3}
        opacity={0.7}
        color="#ffd9b0"
        noise={0.5}
      />

      <SparkBurst
        origin={[0, baseY + 0.12, 0.95]}
        trigger={burst}
        count={compact ? 70 : 120}
        colorA="#ffd27a"
        colorB="#ff7fae"
        speed={3.0}
        size={2.0}
        life={1.8}
        gravity={0.4}
      />
    </group>
  );
}
