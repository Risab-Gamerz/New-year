import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createHeartGeometry } from '../../three/heartGeometry';
import { getGlowTexture } from '../../three/textures';
import { SparkBurst } from './particles';

/**
 * A glossy, glowing 3D heart. Hovering or tapping it releases little sparks.
 */
export default function GlowingHeart({
  position = [0, 0, 0],
  scale = 1,
  interactive = true,
  onPoke,
  glow = 1,
  spin = true,
  bob = 0.06,
  reduced = false,
  sparkCount = 80,
}) {
  const groupRef = useRef(null);
  const materialRef = useRef(null);
  const haloRef = useRef(null);
  const innerHaloRef = useRef(null);
  const hoveredRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const { size } = useThree();
  const compact = size.width < 768 || size.width / Math.max(1, size.height) < 0.9;

  const geometry = useMemo(() => createHeartGeometry('full'), []);
  const glowTex = useMemo(() => getGlowTexture(), []);
  const basePosition = useMemo(() => new THREE.Vector3(...position), [position[0], position[1], position[2]]);

  useEffect(
    () => () => {
      geometry.dispose();
      if (hoveredRef.current) document.body.style.cursor = '';
    },
    [geometry],
  );

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    const pointer = state.pointer;
    const hoveredNow = hoveredRef.current;

    const pulse = reduced ? 1 : 1 + 0.035 * Math.sin(t * 3.1);
    const targetScale = scale * (hoveredNow ? 1.08 : 1) * pulse;
    const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, reduced ? 20 : 7, delta);
    group.scale.setScalar(nextScale);

    group.position.x = basePosition.x + (reduced ? 0 : pointer.x * 0.05);
    group.position.y = basePosition.y + (reduced ? 0 : Math.sin(t * 0.9) * bob + pointer.y * 0.04);
    group.position.z = basePosition.z;

    if (spin && !reduced) {
      group.rotation.y = Math.sin(t * 0.5) * 0.3 + pointer.x * 0.35;
      group.rotation.x = -0.05 + pointer.y * 0.15;
      group.rotation.z = Math.sin(t * 0.35) * 0.035;
    } else {
      group.rotation.y = pointer.x * 0.35;
      group.rotation.x = -0.05 + pointer.y * 0.15;
    }

    if (materialRef.current) {
      materialRef.current.emissiveIntensity = (0.55 + 0.12 * Math.sin(t * 2.5) + (hoveredNow ? 0.3 : 0)) * glow;
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = (0.2 + 0.05 * Math.sin(t * 2.1) + (hoveredNow ? 0.08 : 0)) * glow;
      const hs = (compact ? 3.3 : 4.2) * (1 + 0.04 * Math.sin(t * 1.7));
      haloRef.current.scale.set(hs, hs, 1);
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.material.opacity = (0.24 + 0.06 * Math.sin(t * 2.8)) * glow;
    }
  });

  const handleOver = (event) => {
    if (!interactive) return;
    event.stopPropagation();
    if (!hoveredRef.current) {
      hoveredRef.current = true;
      setHovered(true);
      setBurstKey((value) => value + 1);
      document.body.style.cursor = 'pointer';
    }
  };

  const handleOut = () => {
    if (!hoveredRef.current) return;
    hoveredRef.current = false;
    setHovered(false);
    document.body.style.cursor = '';
  };

  const handleClick = (event) => {
    if (!interactive) return;
    event.stopPropagation();
    setBurstKey((value) => value + 1);
    onPoke?.();
  };

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, 0, -0.06]}
      onPointerOver={interactive ? handleOver : undefined}
      onPointerOut={interactive ? handleOut : undefined}
      onClick={interactive ? handleClick : undefined}
    >
      <sprite ref={haloRef} scale={[5, 5, 1]} raycast={() => null} renderOrder={1}>
        <spriteMaterial
          map={glowTex}
          color="#ff4f8f"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <sprite ref={innerHaloRef} scale={[2.0, 2.0, 1]} position={[0, 0, 0.25]} raycast={() => null} renderOrder={2}>
        <spriteMaterial
          map={glowTex}
          color="#ff9bb9"
          transparent
          opacity={0.24}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
        <meshPhysicalMaterial
          ref={materialRef}
          color="#ff2f66"
          emissive="#ff1e58"
          emissiveIntensity={0.65}
          roughness={0.2}
          metalness={0.3}
          clearcoat={1}
          clearcoatRoughness={0.12}
          reflectivity={0.8}
        />
      </mesh>

      {/* A small bright core so the heart keeps a glossy highlight */}
      <sprite scale={[0.32, 0.32, 1]} position={[-0.32, 0.4, 0.65]} raycast={() => null}>
        <spriteMaterial
          map={glowTex}
          color="#fff1f4"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <SparkBurst
        origin={[0, 0.15, 0.8]}
        trigger={burstKey}
        count={compact ? Math.round(sparkCount * 0.7) : sparkCount}
        colorA="#ffd27a"
        colorB="#ff6f9f"
        speed={3.1}
        size={1.9}
        life={1.6}
        gravity={0.35}
      />
    </group>
  );
}
