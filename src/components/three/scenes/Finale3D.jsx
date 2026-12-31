import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { createHeartGeometry } from '../../../three/heartGeometry';
import { getGlowTexture, seededRandom } from '../../../three/textures';
import { Fireworks, SparkBurst } from '../particles';

const WING_FEATHERS = 9;

function buildWing(side) {
  const glowColors = [
    '#fff0c9',
    '#ffd98f',
    '#ffc27a',
    '#ffa58c',
    '#ff8fb0',
    '#ff7fb8',
    '#e283ee',
    '#c78cf5',
    '#a98cff',
  ];
  const feathers = [];
  for (let i = 0; i < WING_FEATHERS; i += 1) {
    const u = i / (WING_FEATHERS - 1);
    const rootY = 0.48 - u * 0.96;
    const length = 3.05 + Math.sin(u * Math.PI) * 1.35;
    const tipX = side * (0.3 + length);
    const tipY = 1.52 - u * 2.32 + Math.sin(u * Math.PI) * 0.38;
    const start = new THREE.Vector3(side * 0.16, rootY * 0.55, 0);
    const c1 = new THREE.Vector3(side * (0.4 + length * 0.32), rootY + 0.95, 0.12);
    const c2 = new THREE.Vector3(side * (0.5 + length * 0.72), tipY + 0.92, 0.05);
    const end = new THREE.Vector3(tipX, tipY, 0);
    const curve = new THREE.CubicBezierCurve3(start, c1, c2, end);
    const radius = 0.03 + Math.sin(u * Math.PI) * 0.016;
    const geometry = new THREE.TubeGeometry(curve, 32, radius, 6, false);
    feathers.push({
      geometry,
      color: glowColors[i],
      tip: curve.getPoint(1),
      mid: curve.getPoint(0.62),
    });
  }
  return feathers;
}

function Orbiters({ count, reduced, opened, heartY, compact }) {
  const innerRef = useRef(null);
  const outerRef = useRef(null);
  const glow = useMemo(() => getGlowTexture(), []);
  const half = Math.max(1, Math.floor(count / 2));

  const makeGeometry = (n, seed, inner) => {
    const rand = seededRandom(seed);
    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const palette = inner
      ? [new THREE.Color('#ffd27a'), new THREE.Color('#ff86ad'), new THREE.Color('#fff0dc')]
      : [new THREE.Color('#ff7fae'), new THREE.Color('#b58cff'), new THREE.Color('#ffd27a'), new THREE.Color('#ffffff')];
    for (let i = 0; i < n; i += 1) {
      const radius = (inner ? 2.3 : 3.6) + Math.pow(rand(), 0.8) * (inner ? 2.4 : 3.4);
      const angle = rand() * Math.PI * 2;
      const thickness = (rand() - 0.5) * (inner ? 0.9 : 1.5);
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = thickness * 0.55;
      positions[i * 3 + 2] = Math.sin(angle) * radius * (compact ? 0.72 : 0.9);
      const c = palette[Math.floor(rand() * palette.length)];
      const b = 0.6 + rand() * 0.6;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  };

  const innerGeo = useMemo(() => makeGeometry(half, 5151, true), [half, compact]);
  const outerGeo = useMemo(() => makeGeometry(count - half, 9292, false), [count, half, compact]);

  useEffect(
    () => () => {
      innerGeo.dispose();
      outerGeo.dispose();
    },
    [innerGeo, outerGeo],
  );

  useFrame((state, delta) => {
    if (reduced) return;
    const speed = opened ? 0.1 : 0.055;
    if (innerRef.current) innerRef.current.rotation.y += delta * speed;
    if (outerRef.current) outerRef.current.rotation.y -= delta * speed * 0.7;
    if (outerRef.current) outerRef.current.rotation.x = 0.25 + Math.sin(state.clock.elapsedTime * 0.22) * 0.14;
  });

  return (
    <group position={[0, heartY, 0]}>
      <group ref={innerRef} rotation={[0.55, 0, 0.16]}>
        <points geometry={innerGeo} frustumCulled={false} raycast={() => null}>
          <pointsMaterial
            map={glow}
            size={compact ? 0.075 : 0.068}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>
      <group ref={outerRef} rotation={[-0.42, 0.8, -0.2]}>
        <points geometry={outerGeo} frustumCulled={false} raycast={() => null}>
          <pointsMaterial
            map={glow}
            size={compact ? 0.09 : 0.08}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.82}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>
    </group>
  );
}

/**
 * The emotional climax: a huge heart in a galaxy, an opening into wings of
 * light, a golden explosion, fireworks, bloom and a mirrored floor.
 */
export default function Finale3D({ stage, config, reduced, onHeartPoke }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compact = aspect < 0.8 || size.width < 640;
  const opened = stage >= 2;

  const heartY = compact ? 1.5 : 1.25;
  const heartScale = compact ? 1.08 : 1.85;
  // After opening, the heart shrinks to make room for the wings of light.
  const openHeartScale = heartScale * (compact ? 0.64 : 0.62);
  const openHeartY = heartY + (compact ? 0.3 : 0.28);
  const wingScale = compact ? 0.52 : 1.0;

  const heartRootRef = useRef(null);
  const leftHalfRef = useRef(null);
  const rightHalfRef = useRef(null);
  const haloRef = useRef(null);
  const innerHaloRef = useRef(null);
  const flashRef = useRef(null);
  const flashMatRef = useRef(null);
  const wingsRef = useRef(null);
  const leftWingRef = useRef(null);
  const rightWingRef = useRef(null);
  const hoveredRef = useRef(false);
  const openingRef = useRef(false);
  const timelineRef = useRef(null);
  const pokeCountRef = useRef(0);
  const [poke, setPoke] = useState(0);

  const glow = useMemo(() => getGlowTexture(), []);
  const leftGeo = useMemo(() => createHeartGeometry('left'), []);
  const rightGeo = useMemo(() => createHeartGeometry('right'), []);
  const heartMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ff2b63',
        emissive: '#ff1650',
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        reflectivity: 0.8,
      }),
    [],
  );
  const leftWing = useMemo(() => buildWing(-1), []);
  const rightWing = useMemo(() => buildWing(1), []);
  const wingMaterialOffset = WING_FEATHERS;

  // One additive material per feather, kept for clean disposal.
  const wingMaterials = useMemo(
    () =>
      [...leftWing, ...rightWing].map(
        (feather) =>
          new THREE.MeshBasicMaterial({
            color: feather.color,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
            side: THREE.DoubleSide,
          }),
      ),
    [leftWing, rightWing],
  );

  useEffect(
    () => () => {
      leftGeo.dispose();
      rightGeo.dispose();
      heartMaterial.dispose();
      leftWing.forEach((f) => f.geometry.dispose());
      rightWing.forEach((f) => f.geometry.dispose());
      wingMaterials.forEach((m) => m.dispose());
      timelineRef.current?.kill();
      gsap.killTweensOf(heartMaterial);
      if (hoveredRef.current) document.body.style.cursor = '';
    },
    [leftGeo, rightGeo, heartMaterial, leftWing, rightWing, wingMaterials],
  );

  // Opening sequence: heart splits, wings unfurl, a golden shockwave blooms.
  useEffect(() => {
    if (!opened) return undefined;
    const root = heartRootRef.current;
    const left = leftHalfRef.current;
    const right = rightHalfRef.current;
    const wings = wingsRef.current;
    const halo = haloRef.current;

    openingRef.current = true;
    if (reduced) {
      if (root) {
        root.position.set(0, openHeartY, 0);
        root.scale.setScalar(openHeartScale);
      }
      if (left) {
        left.rotation.set(0, 0.4, 0.24);
        left.position.x = -0.12;
      }
      if (right) {
        right.rotation.set(0, -0.4, -0.24);
        right.position.x = 0.12;
      }
      if (wings) {
        wings.visible = true;
        wings.scale.setScalar(wingScale);
        wings.rotation.set(0, 0, 0);
      }
      if (halo) halo.scale.set(6.6, 6.6, 1);
      heartMaterial.emissiveIntensity = 0.9;
      openingRef.current = false;
      return undefined;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        openingRef.current = false;
      },
    });
    timelineRef.current = tl;

    if (halo) {
      tl.to(halo.scale, { x: 7.2, y: 7.2, duration: 0.9, ease: 'power2.out' }, 0);
    }
    if (flashMatRef.current) {
      tl.fromTo(flashMatRef.current, { opacity: 0 }, { opacity: 0.9, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 0);
    }
    if (flashRef.current) {
      tl.fromTo(flashRef.current.scale, { x: 2.5, y: 2.5 }, { x: 14, y: 14, duration: 1.1, ease: 'power2.out' }, 0);
    }
    tl.to(heartMaterial, { emissiveIntensity: 1.25, duration: 0.5, ease: 'power2.in' }, 0);
    if (root) {
      // The heart opens and draws back while the wings grow.
      tl.to(root.position, { y: openHeartY, duration: 1.25, ease: 'power2.out' }, 0.18);
      tl.to(root.scale, { x: openHeartScale, y: openHeartScale, z: openHeartScale, duration: 1.35, ease: 'power2.inOut' }, 0.16);
    }
    if (left) {
      tl.to(left.rotation, { y: 0.4, z: 0.24, duration: 1.3, ease: 'power2.out' }, 0.2);
      tl.to(left.position, { x: -0.12, duration: 1.3, ease: 'power2.out' }, 0.2);
    }
    if (right) {
      tl.to(right.rotation, { y: -0.4, z: -0.24, duration: 1.3, ease: 'power2.out' }, 0.2);
      tl.to(right.position, { x: 0.12, duration: 1.3, ease: 'power2.out' }, 0.2);
    }
    if (wings) {
      wings.visible = true;
      tl.fromTo(wings.scale, { x: wingScale * 0.4, y: wingScale * 0.4, z: wingScale * 0.4 }, { x: wingScale, y: wingScale, z: wingScale, duration: 1.6, ease: 'back.out(1.4)' }, 0.14);
      tl.fromTo(wings.rotation, { z: -0.18 }, { z: 0, duration: 1.9, ease: 'power3.out' }, 0.14);
    }
    if (leftWingRef.current) {
      tl.fromTo(leftWingRef.current.rotation, { y: 1.05 }, { y: 0, duration: 1.6, ease: 'power3.out' }, 0.14);
    }
    if (rightWingRef.current) {
      tl.fromTo(rightWingRef.current.rotation, { y: -1.05 }, { y: 0, duration: 1.6, ease: 'power3.out' }, 0.14);
    }
    tl.to(heartMaterial, { emissiveIntensity: 0.85, duration: 1.6, ease: 'sine.out' }, 0.75);

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, reduced]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const root = heartRootRef.current;
    const pointer = state.pointer;

    if (!opened && root) {
      // Slow breathing heart before it opens.
      const beat = reduced ? 1 : 1 + 0.035 * Math.sin(t * 2.7);
      const glowBoost = stage === 1 ? 0.5 : 0;
      root.rotation.y = reduced ? 0 : Math.sin(t * 0.5) * 0.28 + pointer.x * 0.2;
      root.rotation.x = reduced ? 0 : pointer.y * 0.1 + 0.02;
      root.rotation.z = reduced ? 0 : Math.sin(t * 0.4) * 0.03;
      root.scale.setScalar(heartScale * beat);
      root.position.y = heartY + (reduced ? 0 : Math.sin(t * 0.9) * 0.05);
      heartMaterial.emissiveIntensity = 0.6 + (reduced ? 0 : 0.14 * Math.sin(t * 2.7)) + glowBoost + (hoveredRef.current ? 0.25 : 0);
    } else if (opened && !openingRef.current && root) {
      root.rotation.y = reduced ? 0 : Math.sin(t * 0.45) * 0.12 + pointer.x * 0.24;
      root.rotation.x = reduced ? 0 : pointer.y * 0.08 + 0.02;
      root.position.y = THREE.MathUtils.damp(root.position.y, openHeartY + (reduced ? 0 : Math.sin(t * 0.8) * 0.05), 4, delta);
      heartMaterial.emissiveIntensity = 0.85 + (reduced ? 0 : 0.12 * Math.sin(t * 2.2)) + (hoveredRef.current ? 0.25 : 0);
    }

    if (haloRef.current) {
      if (!opened) {
        haloRef.current.material.opacity = 0.22 + (stage === 1 ? 0.08 : 0) + (reduced ? 0 : 0.04 * Math.sin(t * 2.1));
        const hs = (compact ? 4.6 : 5.4) + (stage === 1 ? 0.7 : 0) + (reduced ? 0 : 0.2 * Math.sin(t * 1.6));
        haloRef.current.scale.set(hs, hs, 1);
      } else if (!reduced) {
        haloRef.current.material.opacity = 0.25 + 0.04 * Math.sin(t * 1.9);
      }
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.material.opacity = (opened ? 0.07 : 0.27) + (reduced ? 0 : 0.04 * Math.sin(t * 2.8));
    }
    if (wingsRef.current && opened) {
      if (!reduced && !openingRef.current) {
        wingsRef.current.rotation.y = Math.sin(t * 0.45) * 0.05;
        wingsRef.current.position.y = heartY + 0.2 + Math.sin(t * 0.8) * 0.05;
      }
    }
  });

  const triggerPoke = () => {
    pokeCountRef.current += 1;
    setPoke(pokeCountRef.current);
  };
  const handleOver = (event) => {
    event.stopPropagation();
    if (!hoveredRef.current) {
      hoveredRef.current = true;
      document.body.style.cursor = 'pointer';
      triggerPoke();
    }
  };
  const handleOut = () => {
    if (!hoveredRef.current) return;
    hoveredRef.current = false;
    document.body.style.cursor = '';
  };
  const handleClick = (event) => {
    event.stopPropagation();
    triggerPoke();
    onHeartPoke?.();
  };

  return (
    <group>
      <ambientLight intensity={0.8} />
      <directionalLight position={[-3, 5, 5]} intensity={2.0} color="#ffd9b0" />
      <directionalLight position={[4, 2, 3]} intensity={1.5} color="#ff7fa8" />
      <pointLight position={[0, 2.2, 4]} intensity={compact ? 26 : 40} color="#ff9bb9" distance={20} decay={2} />

      {/* A soft pool of rose-gold light under the heart, like a reflection on still water.
          It stays soft-edged so no horizon line cuts through the typography. */}
      <sprite position={[0, compact ? -1.6 : -2.15, -1.6]} scale={compact ? [7.5, 2.6, 1] : [16, 4.2, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#ff6f9f"
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <sprite position={[0, compact ? -1.75 : -2.35, -1.5]} scale={compact ? [4.5, 1.4, 1] : [9, 2.2, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#ffd08a"
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <Orbiters count={config.orbiters} reduced={reduced} opened={opened} heartY={heartY} compact={compact} />

      {/* The heart */}
      <group
        ref={heartRootRef}
        position={[0, heartY, 0]}
        scale={heartScale}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <sprite ref={haloRef} scale={[compact ? 4.6 : 5.4, compact ? 4.6 : 5.4, 1]} raycast={() => null} renderOrder={1}>
          <spriteMaterial
            map={glow}
            color="#ff3d86"
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <sprite ref={innerHaloRef} scale={[2.6, 2.6, 1]} position={[0, 0, 0.3]} raycast={() => null} renderOrder={2}>
          <spriteMaterial
            map={glow}
            color="#ffa3be"
            transparent
            opacity={0.27}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        <group ref={leftHalfRef}>
          <mesh geometry={leftGeo}>
            <primitive object={heartMaterial} attach="material" />
          </mesh>
        </group>
        <group ref={rightHalfRef}>
          <mesh geometry={rightGeo}>
            <primitive object={heartMaterial} attach="material" />
          </mesh>
        </group>

        {/* Glossy highlight */}
        <sprite scale={[0.5, 0.5, 1]} position={[-0.5, 0.68, 0.8]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#fff2f4"
            transparent
            opacity={0.2}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        {/* Golden explosion when the heart opens */}
        <SparkBurst
          origin={[0, 0.25, 0.9]}
          trigger={opened ? 1 : 0}
          count={compact ? 170 : 300}
          colorA="#ffd27a"
          colorB="#ff7fae"
          speed={compact ? 7.0 : 6.2}
          size={compact ? 2.8 : 3.2}
          life={2.8}
          gravity={0.62}
        />
        {/* Small sparkles when she touches the heart */}
        <SparkBurst
          origin={[0, 0.1, 0.9]}
          trigger={poke}
          count={compact ? 50 : 80}
          colorA="#ffd27a"
          colorB="#ff6f9f"
          speed={2.4}
          size={1.8}
          life={1.4}
          gravity={0.35}
        />
      </group>

      {/* Wings of light */}
      <group ref={wingsRef} position={[0, heartY + 0.2, -0.15]} scale={0.001} visible={false}>
        <sprite position={[0, 0.2, 0.1]} scale={[2.6, 2.2, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#ffd9b0"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <group ref={leftWingRef}>
          {leftWing.map((feather, i) => (
            <group key={`l-${i}`}>
              <mesh geometry={feather.geometry} material={wingMaterials[i]} raycast={() => null} />
              <sprite position={feather.mid} scale={[0.24, 0.24, 1]} raycast={() => null}>
                <spriteMaterial
                  map={glow}
                  color={feather.color}
                  transparent
                  opacity={0.55}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                />
              </sprite>
              <sprite position={feather.tip} scale={[0.46, 0.46, 1]} raycast={() => null}>
                <spriteMaterial
                  map={glow}
                  color={feather.color}
                  transparent
                  opacity={0.9}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                />
              </sprite>
            </group>
          ))}
        </group>
        <group ref={rightWingRef}>
          {rightWing.map((feather, i) => (
            <group key={`r-${i}`}>
              <mesh geometry={feather.geometry} material={wingMaterials[wingMaterialOffset + i]} raycast={() => null} />
              <sprite position={feather.mid} scale={[0.24, 0.24, 1]} raycast={() => null}>
                <spriteMaterial
                  map={glow}
                  color={feather.color}
                  transparent
                  opacity={0.55}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                />
              </sprite>
              <sprite position={feather.tip} scale={[0.46, 0.46, 1]} raycast={() => null}>
                <spriteMaterial
                  map={glow}
                  color={feather.color}
                  transparent
                  opacity={0.9}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  toneMapped={false}
                />
              </sprite>
            </group>
          ))}
        </group>
      </group>

      {/* Opening flash */}
      <sprite ref={flashRef} position={[0, heartY + 0.15, 1]} scale={[0.001, 0.001, 1]} raycast={() => null} renderOrder={8}>
        <spriteMaterial
          ref={flashMatRef}
          map={glow}
          color="#fff0d4"
          transparent
          opacity={0}
          depthWrite={false}
          depthTest={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <Fireworks
        active={opened}
        bursts={reduced ? 4 : config.fireworkBursts}
        particlesPerBurst={reduced ? 70 : config.fireworkParticles}
        compact={compact}
        low={!config.bloom}
        pace={reduced ? 0.55 : 1}
      />
    </group>
  );
}

