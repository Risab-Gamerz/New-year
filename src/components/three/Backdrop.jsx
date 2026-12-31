import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture, getPetalTexture, seededRandom } from '../../three/textures';
import { STAR_MESSAGES } from '../../lib/constants';
import { SparkBurst } from './particles';

const STAR_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mv.z);
    float tw = 0.58 + 0.42 * sin(uTime * (0.35 + aPhase * 0.75) + aPhase * 38.0);
    vTwinkle = tw;
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uSize * (22.0 / dist) * uPixelRatio, 1.0, 11.0 * uPixelRatio);
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float halo = pow(max(0.0, 1.0 - 2.0 * d), 2.6);
    float core = smoothstep(0.26, 0.0, d);
    vec3 col = vColor * (0.9 + vTwinkle * 0.5 + core * 0.9);
    gl_FragColor = vec4(col, clamp(halo * (0.3 + vTwinkle * 0.5) + core * vTwinkle, 0.0, 1.0));
  }
`;

const STAR_COLORS = ['#f6f2ff', '#cdd8ff', '#ffe3ee', '#ffd59a', '#cbb4ff', '#ffffff'];

function Starfield({ count, reduced, boost = 1 }) {
  const pointsRef = useRef(null);
  const { gl } = useThree();

  const geometry = useMemo(() => {
    const rand = seededRandom(20270101);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const color = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const near = rand() < 0.08;
      positions[i * 3] = (rand() * 2 - 1) * (near ? 11 : 23);
      positions[i * 3 + 1] = (rand() * 2 - 1) * (near ? 7 : 13);
      positions[i * 3 + 2] = near ? -1.5 - rand() * 4 : -5 - rand() * 19;

      color.set(STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)]);
      const brightness = 0.55 + rand() * 0.55;
      colors[i * 3] = color.r * brightness;
      colors[i * 3 + 1] = color.g * brightness;
      colors[i * 3 + 2] = color.b * brightness;

      positions[i * 3] %= 24;
      positions[i * 3 + 1] %= 14;
      sizes[i] = near ? 0.55 + rand() * 0.8 : 0.7 + Math.pow(rand(), 2.4) * 2.6;
      phases[i] = rand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: 1 },
        },
        vertexShader: STAR_VERTEX,
        fragmentShader: STAR_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    material.uniforms.uTime.value = reduced ? 0 : t;
    material.uniforms.uPixelRatio.value = Math.min(2, gl.getPixelRatio());
    material.uniforms.uSize.value = boost;
    if (pointsRef.current && !reduced) pointsRef.current.rotation.z = t * 0.004;
    if (pointsRef.current) pointsRef.current.rotation.y += reduced ? 0 : delta * 0.002;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <primitive object={geometry} attach="geometry" />
      <primitive object={material} attach="material" />
    </points>
  );
}

function Nebula({ reduced, calm }) {
  const groupRef = useRef(null);
  const glow = getGlowTexture();
  const clouds = useMemo(
    () => [
      { position: [-7.5, 2.5, -15], scale: 26, color: '#4a28d8', opacity: 0.4, rot: 0.3 },
      { position: [8, -3.5, -14], scale: 22, color: '#ff3f8f', opacity: 0.26, rot: 1.2 },
      { position: [0.5, 5.5, -17], scale: 30, color: '#1f42c8', opacity: 0.3, rot: 2.1 },
      { position: [4.5, 3.5, -13], scale: 15, color: '#a236ff', opacity: 0.2, rot: 0.8 },
      { position: [-4, -5, -12], scale: 14, color: '#ff7a5c', opacity: 0.14, rot: 2.7 },
    ],
    [],
  );

  useFrame((state) => {
    if (groupRef.current && !reduced) {
      groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.035) * 0.06;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((cloud, index) => (
        <sprite key={index} position={cloud.position} scale={[cloud.scale, cloud.scale * 0.72, 1]}>
          <spriteMaterial
            map={glow}
            color={cloud.color}
            transparent
            opacity={cloud.opacity * (calm ? 0.9 : 1)}
            rotation={cloud.rot}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}

function RosePetals({ count, reduced, calm }) {
  const meshRef = useRef(null);
  const { size } = useThree();
  const compact = size.width < 768 || size.width / Math.max(1, size.height) < 0.8;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const texture = useMemo(() => getPetalTexture(), []);

  const petals = useMemo(() => {
    const rand = seededRandom(777);
    const spreadX = compact ? 2.7 : 8.2;
    return Array.from({ length: count }, () => ({
      baseX: (rand() * 2 - 1) * spreadX,
      baseY: rand() * 10 - 5,
      z: compact ? -1.4 + rand() * 4.6 : -2.6 + rand() * 6.4,
      speed: 0.16 + rand() * 0.3,
      sway: 0.35 + rand() * 0.75,
      phase: rand() * Math.PI * 2,
      spin: 0.25 + rand() * 0.6,
      rotX: rand() * Math.PI * 2,
      rotY: rand() * Math.PI * 2,
      rotZ: rand() * Math.PI * 2,
      scale: 0.13 + rand() * 0.2,
    }));
  }, [count, compact]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    petals.forEach((p, i) => {
      dummy.position.set(p.baseX, p.baseY, p.z);
      dummy.rotation.set(p.rotX, p.rotY, p.rotZ);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [petals, dummy]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh || reduced) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < petals.length; i += 1) {
      const p = petals[i];
      let y = p.baseY - p.speed * t;
      y = ((((y + 5) % 10) + 10) % 10) - 5;
      dummy.position.set(p.baseX + Math.sin(t * p.sway + p.phase) * 0.55, y, p.z);
      dummy.rotation.set(p.rotX + t * p.spin, p.rotY + t * p.spin * 0.7, p.rotZ + Math.sin(t * 0.4 + p.phase) * 0.6);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count <= 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false}>
      <planeGeometry args={[1, 1.25]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={calm ? 0.62 : 0.86}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

function WishStar({ position, color, compact, interactive, reduced, onSelect, seed }) {
  const spriteRef = useRef(null);
  const hoveredRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [burst, setBurst] = useState(0);
  const glow = getGlowTexture();
  const baseScale = compact ? 0.23 : 0.21;

  useEffect(
    () => () => {
      if (hoveredRef.current) document.body.style.cursor = '';
    },
    [],
  );

  useFrame((state, delta) => {
    const sprite = spriteRef.current;
    if (!sprite) return;
    const t = state.clock.elapsedTime;
    const pulse = reduced ? 1 : 1 + 0.16 * Math.sin(t * 1.8 + seed * 9);
    const target = baseScale * pulse * (hoveredRef.current ? 1.5 : 1);
    const next = THREE.MathUtils.damp(sprite.scale.x, target, 8, delta);
    sprite.scale.set(next, next, 1);
    sprite.material.opacity = THREE.MathUtils.damp(
      sprite.material.opacity,
      interactive ? (hoveredRef.current ? 1 : 0.85 + 0.15 * Math.sin(t * 2.2 + seed * 5)) : 0.42,
      6,
      delta,
    );
  });

  const handleOver = (event) => {
    if (!interactive) return;
    event.stopPropagation();
    hoveredRef.current = true;
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };
  const handleOut = () => {
    hoveredRef.current = false;
    setHovered(false);
    document.body.style.cursor = '';
  };
  const handleClick = (event) => {
    if (!interactive) return;
    event.stopPropagation();
    setBurst((value) => value + 1);
    onSelect?.(STAR_MESSAGES[seed % STAR_MESSAGES.length]);
  };

  return (
    <group position={position}>
      <sprite
        ref={spriteRef}
        scale={[baseScale, baseScale, 1]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        renderOrder={3}
      >
        <spriteMaterial
          map={glow}
          color={color}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <SparkBurst
        origin={[0, 0, 0]}
        trigger={burst}
        count={compact ? 22 : 36}
        colorA={color}
        colorB="#fff2df"
        speed={2.1}
        size={1.5}
        life={1.15}
        gravity={0.25}
      />
      {hovered && (
        <sprite scale={[baseScale * 3.0, baseScale * 3.0, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#ffe6c7"
            transparent
            opacity={0.2}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      )}
    </group>
  );
}

function SpecialStars({ count, interactive, onStarSelect, reduced }) {
  const { size } = useThree();
  const compact = size.width < 768 || size.width / Math.max(1, size.height) < 0.8;
  const stars = useMemo(() => {
    const rand = seededRandom(2461);
    const colors = ['#ffbf7a', '#ff8fb3', '#fff1d6', '#d9b8ff', '#ffd27a', '#ff9fc4'];
    return Array.from({ length: count }, (_, i) => {
      let fx = rand() * 2 - 1;
      if (Math.abs(fx) < 0.3) fx += fx >= 0 ? 0.34 : -0.34;
      fx = Math.max(-1, Math.min(1, fx));
      const fy = rand() * 2 - 1;
      return {
        position: [fx * (compact ? 1.25 : 4.25), fy * (compact ? 2.35 : 2.15), 0.3 + rand() * 0.7],
        color: colors[i % colors.length],
        seed: i,
      };
    });
  }, [count, compact]);

  return (
    <group>
      {stars.map((star, i) => (
        <WishStar
          key={i}
          position={star.position}
          color={star.color}
          compact={compact}
          interactive={interactive}
          reduced={reduced}
          seed={i + star.seed}
          onSelect={onStarSelect}
        />
      ))}
    </group>
  );
}

export default function Backdrop({ phase, config, onStarSelect, reduced, interactive }) {
  const calm = phase === 'secret';
  const starBoost = config.bloom ? 1 : 1.2;

  return (
    <group>
      <Starfield count={config.stars} reduced={reduced} boost={starBoost} />
      <Nebula reduced={reduced} calm={calm} />
      <SpecialStars
        count={config.specialStars}
        interactive={interactive}
        onStarSelect={onStarSelect}
        reduced={reduced}
      />
      <RosePetals count={config.petals} reduced={reduced} calm={calm || phase === 'finale'} />
    </group>
  );
}
