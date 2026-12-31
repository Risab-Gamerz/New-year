import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture, seededRandom } from '../../../three/textures';

const ORB_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uBass;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vWave;

  void main() {
    vec3 p = position;
    float wave =
      sin(p.x * 3.4 + uTime * 1.5) *
      sin(p.y * 4.1 + uTime * 1.1) *
      sin(p.z * 3.0 - uTime * 0.85);
    float ripple = sin(length(p.xz) * 7.0 - uTime * 3.0 + p.y * 2.0) * 0.5;
    float disp = (wave * 0.08 + ripple * 0.035) * (0.75 + uLevel * 2.8 + uBass * 0.8);
    p += normal * disp;

    vWave = wave + ripple * 0.5;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const ORB_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uBass;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vWave;

  void main() {
    vec3 viewDir = normalize(-vViewPos);
    float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormal), viewDir)), 0.0, 1.0), 2.1);

    vec3 rose = vec3(1.0, 0.34, 0.56);
    vec3 violet = vec3(0.52, 0.3, 1.0);
    vec3 gold = vec3(1.0, 0.76, 0.42);

    float band = 0.5 + 0.5 * sin(vWave * 3.2 + uTime * 0.55 + vViewPos.y * 1.8);
    vec3 col = mix(violet, rose, band);
    col = mix(col, gold, fresnel * 0.62 + uBass * 0.12);
    col *= 0.55 + fresnel * 1.55 + uLevel * 1.1;

    float alpha = 0.5 + fresnel * 0.48;
    gl_FragColor = vec4(col, alpha);
  }
`;

const RING_COLORS = ['#ff7fae', '#ffd27a', '#b58cff'];

function MusicDust({ count, reduced }) {
  const pointsRef = useRef(null);
  const glow = useMemo(() => getGlowTexture(), []);
  const geometry = useMemo(() => {
    const rand = seededRandom(8080);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color('#ff86b0'), new THREE.Color('#ffd27a'), new THREE.Color('#a98cff'), new THREE.Color('#fff0e0')];
    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = 1.55 + Math.pow(rand(), 0.7) * 1.9;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (rand() - 0.5) * 0.5 + Math.sin(angle * 3) * 0.12;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      const c = palette[Math.floor(rand() * palette.length)];
      const b = 0.55 + rand() * 0.6;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    if (pointsRef.current && !reduced) pointsRef.current.rotation.y += delta * 0.12;
  });

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} raycast={() => null}>
      <pointsMaterial
        map={glow}
        size={0.08}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/**
 * "Our song" scene: a living crystal orb with a circular visualizer that
 * responds to the music when it plays.
 */
export default function Music3D({ levelsRef, reduced, low }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  // Must match the wide-layout media query in index.css and CameraRig.
  const wide =
    size.width >= 1280 ||
    (size.width >= 1000 && aspect >= 1.45) ||
    (size.width >= 640 && aspect >= 1.4 && size.height <= 560);
  const compact = !wide;
  const glow = useMemo(() => getGlowTexture(), []);

  const rootRef = useRef(null);
  const orbGroupRef = useRef(null);
  const orbMaterialRef = useRef(null);
  const haloRef = useRef(null);
  const ringRefs = useRef([]);
  const barRefs = useRef([]);
  const levelRef = useRef(0);
  const bassRef = useRef(0);
  const timeRef = useRef(0);

  const orbGeometry = useMemo(() => new THREE.IcosahedronGeometry(1.15, compact ? 4 : 5), [compact]);
  const orbMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLevel: { value: 0 },
          uBass: { value: 0 },
        },
        vertexShader: ORB_VERTEX,
        fragmentShader: ORB_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(
    () => () => {
      orbGeometry.dispose();
      orbMaterial.dispose();
    },
    [orbGeometry, orbMaterial],
  );

  const BAR_COUNT = 20;
  const barAngles = useMemo(() => Array.from({ length: BAR_COUNT }, (_, i) => (i / BAR_COUNT) * Math.PI * 2), []);
  const barColors = useMemo(
    () => Array.from({ length: BAR_COUNT }, (_, i) => ['#ff7fae', '#ffd27a', '#b58cff'][i % 3]),
    [],
  );

  const orbBase = wide ? [2.55, 0.12, 0.4] : [0, 1.46, 0.3];
  const orbScale = wide ? 1.0 : 0.68;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const levels = levelsRef?.current || { level: 0, bass: 0 };
    const dt = Math.min(0.05, delta);
    timeRef.current += dt;
    levelRef.current = THREE.MathUtils.damp(levelRef.current, levels.level, 6, dt);
    bassRef.current = THREE.MathUtils.damp(bassRef.current, levels.bass, 7, dt);
    const level = levelRef.current;
    const bass = bassRef.current;

    orbMaterial.uniforms.uTime.value = reduced ? 0 : timeRef.current;
    orbMaterial.uniforms.uLevel.value = level;
    orbMaterial.uniforms.uBass.value = bass;

    if (rootRef.current) {
      rootRef.current.rotation.y = reduced ? 0 : state.pointer.x * 0.14;
      rootRef.current.rotation.x = reduced || compact ? 0 : -state.pointer.y * 0.08;
    }

    const group = orbGroupRef.current;
    if (group) {
      group.position.y = orbBase[1] + (reduced ? 0 : Math.sin(t * 0.75) * 0.06) + bass * 0.1;
      const s = orbScale * (1 + (reduced ? 0 : 0.025 * Math.sin(t * 1.6)) + bass * 0.045);
      group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, s, 7, dt));
    }

    if (haloRef.current) {
      haloRef.current.material.opacity = 0.3 + level * 0.18 + 0.04 * Math.sin(t * 2.1);
      const hs = 5.6 + bass * 0.8;
      haloRef.current.scale.set(hs, hs, 1);
    }

    ringRefs.current.forEach((ring, i) => {
      if (!ring) return;
      ring.rotation.x = Math.PI / 2 + Math.sin(t * 0.35 + i * 1.7) * 0.42;
      ring.rotation.y = (reduced ? 0 : t * 0.22 * (i % 2 ? -1 : 1)) + i * 0.9;
      ring.rotation.z = Math.cos(t * 0.28 + i) * 0.3;
      const rs = 1 + bass * 0.07 + 0.02 * Math.sin(t * 1.3 + i);
      ring.scale.setScalar(rs);
    });

    barRefs.current.forEach((bar, i) => {
      if (!bar) return;
      const angle = barAngles[i];
      const beat = Math.abs(Math.sin(t * (2.1 + (i % 5) * 0.14) + i * 0.62));
      const h = 0.12 + (0.16 + level * 1.35 + bass * 0.35) * (0.35 + 0.65 * beat) * (i % 2 ? 0.86 : 1);
      bar.scale.y = THREE.MathUtils.damp(bar.scale.y, h, 9, dt);
      const radius = 2.25;
      bar.position.set(Math.cos(angle) * radius, -1.12 + bar.scale.y * 0.5, Math.sin(angle) * radius);
      bar.rotation.y = -angle;
    });
  });

  return (
    <group ref={rootRef}>
      <ambientLight intensity={0.5} />
      <MusicDust count={compact ? 80 : 150} reduced={reduced} />

      <group ref={orbGroupRef} position={orbBase} scale={orbScale}>
        <sprite ref={haloRef} scale={[5.6, 5.6, 1]} raycast={() => null} renderOrder={1}>
          <spriteMaterial
            map={glow}
            color="#ff4f9a"
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <sprite scale={[3.0, 3.0, 1]} raycast={() => null} renderOrder={1}>
          <spriteMaterial
            map={glow}
            color="#7a4cff"
            transparent
            opacity={0.36}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        <mesh geometry={orbGeometry} raycast={() => null}>
          <primitive object={orbMaterial} attach="material" ref={orbMaterialRef} />
        </mesh>

        {/* Inner heart-light at the centre of the orb */}
        <sprite scale={[1.5, 1.5, 1]} raycast={() => null} renderOrder={2}>
          <spriteMaterial
            map={glow}
            color="#ffd9c2"
            transparent
            opacity={0.75}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        {[1.62, 1.95, 2.3].map((radius, i) => (
          <mesh
            key={i}
            ref={(node) => {
              ringRefs.current[i] = node;
            }}
            raycast={() => null}
          >
            <torusGeometry args={[radius, i === 1 ? 0.013 : 0.009, 8, 128]} />
            <meshBasicMaterial
              color={RING_COLORS[i]}
              transparent
              opacity={i === 1 ? 0.55 : 0.42}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Circular equalizer under the orb */}
        <group position={[0, 0, 0]}>
          {barAngles.map((_, i) => (
            <mesh
              key={i}
              ref={(node) => {
                barRefs.current[i] = node;
              }}
              raycast={() => null}
            >
              <boxGeometry args={[0.055, 1, 0.055]} />
              <meshBasicMaterial
                color={barColors[i]}
                transparent
                opacity={0.86}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
