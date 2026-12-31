import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture, getPetalTexture, seededRandom } from '../../../three/textures';
import { Fireworks } from '../particles';

export const DATE_WALK_START_Z = 2;
export const DATE_WALK_END_Z = -13.4;
export const DATE_FRONT_RAIL_Z = -15.4;
const WALK_DURATION = 7.5;
const DECK_START_Z = 12;
const POST_Z = [10.5, 6.5, 2.5, -1.5, -5.5, -9.5, -13.8];
const DECK_HALF_WIDTH = 2.8;
const DECK_LENGTH = DECK_START_Z - DATE_FRONT_RAIL_Z;
const DECK_CENTER_Z = (DECK_START_Z + DATE_FRONT_RAIL_Z) / 2;

const SKY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    float y = vUv.y;
    // The horizon sits around y = 0.2 on these tall planes.
    vec3 top = vec3(0.055, 0.025, 0.17);
    vec3 mid = vec3(0.30, 0.10, 0.40);
    vec3 low = vec3(0.74, 0.26, 0.45);
    vec3 horizon = vec3(0.95, 0.55, 0.46);

    vec3 col = mix(horizon, low, smoothstep(0.19, 0.25, y));
    col = mix(col, mid, smoothstep(0.23, 0.36, y));
    col = mix(col, top, smoothstep(0.34, 0.66, y));

    // Warm blush glow where the sun has just set.
    float glow = exp(-pow((vUv.x - 0.5) * 2.4, 2.0)) * exp(-pow((y - 0.215) * 16.0, 2.0));
    col += vec3(0.55, 0.32, 0.18) * glow * 0.5;

    // Faint pin stars high in the sky.
    vec2 cell = floor(vUv * vec2(300.0, 150.0));
    float star = step(0.9972, hash(cell));
    float twinkle = 0.55 + 0.45 * sin(vUv.x * 900.0 + vUv.y * 600.0);
    col += vec3(1.0, 0.92, 0.86) * star * smoothstep(0.3, 0.55, y) * twinkle * 0.9;

    // Soft pink cloud bands just above the horizon.
    float band = sin(vUv.x * 13.0 + y * 52.0) * 0.5 + 0.5;
    col += vec3(0.3, 0.12, 0.22) * smoothstep(0.72, 1.0, band) * smoothstep(0.2, 0.3, y) * smoothstep(0.42, 0.3, y) * 0.4;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const WATER_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uFire;
  varying vec3 vWorld;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    float depth = max(0.0, -vWorld.z);
    float far = smoothstep(0.0, 95.0, depth);
    vec3 nearCol = vec3(0.10, 0.035, 0.15);
    vec3 farCol = vec3(0.46, 0.18, 0.38);
    vec3 col = mix(nearCol, farCol, far);

    // Warm rose-gold light where the sky meets the sea.
    col += vec3(0.62, 0.30, 0.24) * smoothstep(28.0, 95.0, depth) * 0.9;

    // Slow wave stripes that drift toward the shore.
    float wave = sin(vWorld.x * 0.55 + sin(depth * 0.32 + uTime * 0.7) * 1.5 + depth * 0.85 - uTime * 1.05);
    float streaks = smoothstep(0.78, 1.0, wave);
    col += vec3(0.62, 0.34, 0.48) * streaks * (0.35 + 0.65 * far) * 0.42;

    // Tiny warm moonlit sparkles.
    vec2 cell = floor(vec2(vWorld.x * 1.4, depth * 1.4 + uTime * 0.45));
    col += vec3(1.0, 0.78, 0.68) * step(0.985, hash(cell)) * 0.52;

    // Warm reflections of the fireworks on the water.
    float spread = smoothstep(46.0, 8.0, abs(vWorld.x));
    float ripples = 0.5 + 0.5 * sin(depth * 1.9 - uTime * 1.8 + vWorld.x * 0.7);
    vec3 fireCol = mix(vec3(1.0, 0.42, 0.62), vec3(1.0, 0.76, 0.44), 0.5 + 0.5 * sin(uTime * 0.6 + depth * 0.18));
    col += fireCol * uFire * spread * ripples * 0.3;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function SkyBackdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <>
      <mesh position={[0, 46, -118]} raycast={() => null} renderOrder={-5}>
        <planeGeometry args={[430, 150]} />
        <primitive object={material} attach="material" />
      </mesh>
      {/* Matching sky behind the shore, so the walk toward the camera is framed too. */}
      <mesh position={[0, 40, 78]} rotation={[0, Math.PI, 0]} raycast={() => null} renderOrder={-5}>
        <planeGeometry args={[300, 130]} />
        <primitive object={material} attach="material" />
      </mesh>
    </>
  );
}

function Water({ reduced, fire }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFire: { value: 0 } },
        vertexShader: WATER_VERTEX,
        fragmentShader: WATER_FRAGMENT,
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    material.uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime;
    material.uniforms.uFire.value = THREE.MathUtils.damp(
      material.uniforms.uFire.value,
      fire ? 1 : 0,
      reduced ? 25 : 1.4,
      Math.min(0.05, delta),
    );
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.62, -55]} raycast={() => null}>
      <planeGeometry args={[220, 190]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function Railing() {
  const sidePosts = useMemo(() => {
    const list = [];
    for (let z = DECK_START_Z - 0.4; z >= DATE_FRONT_RAIL_Z; z -= 2.2) list.push(z);
    return list;
  }, []);

  return (
    <group raycast={() => null}>
      {/* Front rails leave a small opening in the middle, like a pier lookout. */}
      {[0.95, 0.52].map((y) =>
        [-1, 1].map((side) => (
          <mesh
            key={`front-rail-${y}-${side}`}
            position={[side * (DECK_HALF_WIDTH - 0.12 + 1.3) / 2, y, DATE_FRONT_RAIL_Z]}
            raycast={() => null}
          >
            <boxGeometry args={[DECK_HALF_WIDTH - 0.12 - 1.3, 0.07, 0.08]} />
            <meshStandardMaterial color="#4a2436" roughness={0.5} metalness={0.35} />
          </mesh>
        )),
      )}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (DECK_HALF_WIDTH - 0.12), 0, 0]}>
          <mesh position={[0, 0.95, DECK_CENTER_Z]} raycast={() => null}>
            <boxGeometry args={[0.08, 0.08, DECK_LENGTH]} />
            <meshStandardMaterial color="#4a2436" roughness={0.5} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.52, DECK_CENTER_Z]} raycast={() => null}>
            <boxGeometry args={[0.05, 0.05, DECK_LENGTH]} />
            <meshStandardMaterial color="#4a2436" roughness={0.5} metalness={0.35} />
          </mesh>
          {sidePosts.map((z) => (
            <mesh key={z} position={[0, 0.48, z]} raycast={() => null}>
              <boxGeometry args={[0.06, 0.96, 0.06]} />
              <meshStandardMaterial color="#4a2436" roughness={0.5} metalness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
      {[-2.1, -1.32, 1.32, 2.1].map((x) => (
        <mesh key={`front-${x}`} position={[x, 0.48, DATE_FRONT_RAIL_Z]} raycast={() => null}>
          <boxGeometry args={[0.06, 0.96, 0.06]} />
          <meshStandardMaterial color="#4a2436" roughness={0.5} metalness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function LanternPost({ position, glow, lit, compact }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.3, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.045, 0.07, 2.6, 8]} />
        <meshStandardMaterial color="#3a2233" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0, 2.68, 0]} raycast={() => null}>
        <sphereGeometry args={[0.125, 16, 16]} />
        <meshBasicMaterial color="#ffe4c4" toneMapped={false} />
      </mesh>
      <sprite position={[0, 2.68, 0]} scale={[1.15, 1.15, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#ff9e86"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      {lit && <pointLight position={[0, 2.5, 0]} intensity={compact ? 5 : 7} distance={8.5} decay={2} color="#ffb585" />}
    </group>
  );
}

function StringLights({ glow }) {
  const geometry = useMemo(() => {
    const bulbs = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < POST_Z.length - 1; i += 1) {
        const z0 = POST_Z[i];
        const z1 = POST_Z[i + 1];
        for (let j = 1; j <= 8; j += 1) {
          const t = j / 9;
          bulbs.push(side * (DECK_HALF_WIDTH - 0.14), 2.45 - Math.sin(Math.PI * t) * 0.5, THREE.MathUtils.lerp(z0, z1, t));
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
    return geo;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry} frustumCulled={false} raycast={() => null}>
      <pointsMaterial
        map={glow}
        size={0.36}
        sizeAttenuation
        color="#ffd2b4"
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/** Soft pink bokeh that floats around the pier like fireflies. */
function LoveLights({ glow, compact, reduced }) {
  const groupRef = useRef(null);
  const lights = useMemo(() => {
    const rand = seededRandom(2027);
    return Array.from({ length: compact ? 8 : 12 }, () => ({
      x: (rand() < 0.5 ? -1 : 1) * (1.25 + rand() * 1.3) * (compact ? 0.85 : 1),
      y: 0.5 + rand() * 2.4,
      z: 8 - rand() * 21,
      scale: 0.14 + rand() * 0.2,
      color: ['#ff9fbd', '#ffd0a0', '#ffb6d9', '#ffe0b8'][Math.floor(rand() * 4)],
      phase: rand() * Math.PI * 2,
      baseY: 0,
    }));
  }, [compact]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || reduced) return;
    const t = state.clock.elapsedTime;
    group.children.forEach((sprite, i) => {
      const light = lights[i];
      if (!light) return;
      sprite.position.y = light.y + Math.sin(t * 0.55 + light.phase) * 0.28;
      sprite.position.x = light.x + Math.sin(t * 0.32 + light.phase * 1.7) * 0.22;
    });
  });

  return (
    <group ref={groupRef}>
      {lights.map((light, i) => (
        <sprite key={i} position={[light.x, light.y, light.z]} scale={[light.scale, light.scale, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color={light.color}
            transparent
            opacity={0.4}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      ))}
    </group>
  );
}

/** Distant warm lights along the shore, seen while they walk toward the camera. */
function ShoreLights({ glow, compact, reduced }) {
  const groupRef = useRef(null);
  const lights = useMemo(() => {
    const rand = seededRandom(4242);
    const count = compact ? 34 : 56;
    return Array.from({ length: count }, () => ({
      x: (rand() * 2 - 1) * (compact ? 9 : 18),
      y: 0.35 + Math.pow(rand(), 1.6) * 2.6,
      scale: 0.22 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      color: ['#ffd08a', '#ff9fbd', '#ffb98f', '#ffe6c4', '#e6a8ff'][Math.floor(rand() * 5)],
    }));
  }, [compact]);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || reduced) return;
    const t = state.clock.elapsedTime;
    group.children.forEach((sprite, i) => {
      const light = lights[i];
      if (!light) return;
      sprite.material.opacity = 0.55 + 0.35 * Math.sin(t * 1.3 + light.phase);
    });
  });

  return (
    <group ref={groupRef}>
      {lights.map((light, i) => (
        <sprite
          key={i}
          position={[light.x, light.y, 21 + (i % 3) * 2.2]}
          scale={[light.scale, light.scale, 1]}
          raycast={() => null}
        >
          <spriteMaterial
            map={glow}
            color={light.color}
            transparent
            opacity={0.75}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      ))}
    </group>
  );
}

/** Rose petals that drift up around the pier. */
function FloatingPetals({ count, reduced }) {
  const meshRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const texture = useMemo(() => getPetalTexture(), []);
  const petals = useMemo(() => {
    const rand = seededRandom(1314);
    return Array.from({ length: count }, () => ({
      x: (rand() * 2 - 1) * 2.1,
      z: 7 - rand() * 21,
      y: rand() * 3.4,
      speed: 0.12 + rand() * 0.16,
      sway: 0.25 + rand() * 0.4,
      phase: rand() * Math.PI * 2,
      spin: 0.2 + rand() * 0.4,
      scale: 0.09 + rand() * 0.09,
    }));
  }, [count]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = reduced ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < petals.length; i += 1) {
      const p = petals[i];
      const y = (p.y + p.speed * t) % 3.4;
      dummy.position.set(p.x + Math.sin(t * p.sway + p.phase) * 0.35, 0.25 + y, p.z);
      dummy.rotation.set(t * p.spin + p.phase, t * p.spin * 0.6, Math.sin(t * 0.5 + p.phase) * 0.7);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count <= 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} frustumCulled={false} raycast={() => null}>
      <planeGeometry args={[1, 1.25]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0.85}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

const SKIN = '#f2bd95';
const SKIN_DARK = '#e8aa80';
const HAIR = '#2c1c33';
const HAIR_SOFT = '#3a2238';

function Face({ scale = 1, blushOpacity = 0.55 }) {
  return (
    <group scale={scale}>
      {/* Eyes with a bright sparkle */}
      {[-0.085, 0.085].map((x) => (
        <group key={x} position={[x, 0.01, -0.213]}>
          <mesh raycast={() => null}>
            <sphereGeometry args={[0.034, 14, 14]} />
            <meshStandardMaterial color="#22131f" roughness={0.35} />
          </mesh>
          <mesh position={[x > 0 ? 0.012 : -0.012, 0.014, -0.01]} raycast={() => null}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshBasicMaterial color="#fff6ee" />
          </mesh>
          <mesh position={[x > 0 ? -0.01 : 0.01, -0.012, -0.008]} raycast={() => null}>
            <sphereGeometry args={[0.006, 6, 6]} />
            <meshBasicMaterial color="#ffd9e4" />
          </mesh>
        </group>
      ))}
      {/* Rosy cheeks */}
      {[-0.145, 0.145].map((x) => (
        <mesh key={x} position={[x, -0.06, -0.188]} scale={[1.0, 0.62, 0.4]} raycast={() => null}>
          <sphereGeometry args={[0.055, 14, 12]} />
          <meshBasicMaterial color="#ff7f9e" transparent opacity={blushOpacity} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {/* A small happy smile */}
      <mesh position={[0, -0.068, -0.222]} rotation={[0, 0, Math.PI]} raycast={() => null}>
        <torusGeometry args={[0.045, 0.011, 8, 18, Math.PI]} />
        <meshBasicMaterial color="#8a3550" />
      </mesh>
    </group>
  );
}

function Fringe({ hairColor }) {
  return (
    <>
      <mesh position={[-0.115, 0.13, -0.175]} raycast={() => null}>
        <sphereGeometry args={[0.08, 16, 14]} />
        <meshStandardMaterial color={hairColor} roughness={0.72} />
      </mesh>
      <mesh position={[0.0, 0.16, -0.185]} raycast={() => null}>
        <sphereGeometry args={[0.085, 16, 14]} />
        <meshStandardMaterial color={hairColor} roughness={0.72} />
      </mesh>
      <mesh position={[0.115, 0.13, -0.175]} raycast={() => null}>
        <sphereGeometry args={[0.075, 16, 14]} />
        <meshStandardMaterial color={hairColor} roughness={0.72} />
      </mesh>
    </>
  );
}

/**
 * A cute chibi figure. `variant` picks Risab (navy shirt, short hair) or
 * Chenu (red dress, long hair with a pink bow). The inner arms reach for
 * each other so the couple holds hands; the outer limbs swing while walking.
 */
function Person({ variant, stage, reduced, phaseOffset }) {
  const isRisab = variant === 'risab';
  const legL = useRef(null);
  const legR = useRef(null);
  const armL = useRef(null);
  const armR = useRef(null);
  const bodyRef = useRef(null);
  const headRef = useRef(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);
    const walking = stage === 1 && !reduced;
    const swayAmount = walking ? 0.5 : 0.1;
    const swing = walking ? Math.sin(t * 5.6 + phaseOffset) * swayAmount : 0;

    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (bodyRef.current) {
      bodyRef.current.position.y = reduced
        ? 0
        : walking
          ? Math.abs(Math.sin(t * 5.6 + phaseOffset)) * 0.045
          : Math.sin(t * 1.7 + phaseOffset) * 0.014;
    }
    // Outer arms swing gently; the hand-holding arms stay joined.
    if (isRisab) {
      if (armL.current) armL.current.rotation.x = -swing * 0.55;
    } else if (armR.current) {
      armR.current.rotation.x = -swing * 0.55;
    }
    if (headRef.current) {
      const tilting = stage >= 2 ? (isRisab ? -0.14 : 0.17) : walking ? Math.sin(t * 5.6 + phaseOffset) * 0.035 : 0.035;
      const target = reduced ? (stage >= 2 ? (isRisab ? -0.14 : 0.17) : 0) : tilting;
      headRef.current.rotation.z = THREE.MathUtils.damp(headRef.current.rotation.z, target, 3.0, dt);
    }
  });

  const skin = <meshStandardMaterial color={SKIN} roughness={0.62} />;
  const skinLeg = <meshStandardMaterial color={SKIN_DARK} roughness={0.66} />;
  const hairMat = <meshStandardMaterial color={HAIR} roughness={0.72} />;

  return (
    <group>
      <group ref={bodyRef}>
        {isRisab ? (
          <>
            {/* Shoes */}
            {[-0.085, 0.085].map((x) => (
              <mesh key={`shoe-${x}`} position={[x, 0.065, -0.035]} scale={[1, 0.6, 1.45]} raycast={() => null}>
                <sphereGeometry args={[0.085, 14, 10]} />
                <meshStandardMaterial color="#33283f" roughness={0.6} />
              </mesh>
            ))}
            {/* Legs */}
            {[-0.085, 0.085].map((x, i) => (
              <group key={`leg-${x}`} ref={i === 0 ? legL : legR} position={[x, 0.68, 0]}>
                <mesh position={[0, -0.29, 0]} raycast={() => null}>
                  <capsuleGeometry args={[0.062, 0.34, 4, 12]} />
                  <meshStandardMaterial color="#25305c" roughness={0.72} />
                </mesh>
              </group>
            ))}
            {/* Torso */}
            <mesh position={[0, 0.86, 0]} raycast={() => null}>
              <capsuleGeometry args={[0.165, 0.26, 6, 18]} />
              <meshStandardMaterial color="#33498c" roughness={0.62} />
            </mesh>
            {/* Tiny heart pin on the shirt */}
            <mesh position={[0.075, 0.97, -0.168]} scale={[1, 0.92, 0.5]} raycast={() => null}>
              <sphereGeometry args={[0.032, 12, 10]} />
              <meshBasicMaterial color="#ff7ba5" toneMapped={false} />
            </mesh>
            {/* Outer arm (swings) */}
            <group ref={armL} position={[-0.17, 1.02, 0]} rotation={[0, 0, -0.3]}>
              <mesh position={[0, -0.16, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.052, 0.21, 4, 12]} />
                <meshStandardMaterial color="#33498c" roughness={0.62} />
              </mesh>
              <mesh position={[0, -0.335, 0]} raycast={() => null}>
                <sphereGeometry args={[0.062, 14, 12]} />
                {skin}
              </mesh>
            </group>
            {/* Inner arm reaches for Chenu's hand */}
            <group ref={armR} position={[0.17, 1.02, 0]} rotation={[0, 0, 0.62]}>
              <mesh position={[0, -0.16, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.052, 0.21, 4, 12]} />
                <meshStandardMaterial color="#33498c" roughness={0.62} />
              </mesh>
              <mesh position={[0, -0.335, 0]} raycast={() => null}>
                <sphereGeometry args={[0.064, 14, 12]} />
                {skin}
              </mesh>
            </group>
            {/* Head */}
            <group ref={headRef} position={[0, 1.36, 0]}>
              <mesh position={[0, -0.2, 0]} raycast={() => null}>
                <cylinderGeometry args={[0.06, 0.07, 0.1, 12]} />
                {skin}
              </mesh>
              <mesh raycast={() => null}>
                <sphereGeometry args={[0.24, 28, 22]} />
                <meshStandardMaterial color={SKIN} roughness={0.62} />
              </mesh>
              {[-0.238, 0.238].map((x) => (
                <mesh key={`ear-${x}`} position={[x, -0.015, 0]} raycast={() => null}>
                  <sphereGeometry args={[0.045, 12, 10]} />
                  {skin}
                </mesh>
              ))}
              {/* Hair cap and soft fringe */}
              <mesh position={[0, 0.055, 0.04]} scale={[1.02, 0.97, 1.0]} raycast={() => null}>
                <sphereGeometry args={[0.258, 28, 22]} />
                {hairMat}
              </mesh>
              <Fringe hairColor={HAIR} />
              <Face blushOpacity={0.5} />
            </group>
          </>
        ) : (
          <>
            {/* Shoes */}
            {[-0.075, 0.075].map((x) => (
              <mesh key={`shoe-${x}`} position={[x, 0.085, -0.03]} scale={[1, 0.58, 1.4]} raycast={() => null}>
                <sphereGeometry args={[0.075, 14, 10]} />
                <meshStandardMaterial color="#a52a4d" roughness={0.55} />
              </mesh>
            ))}
            {/* Legs */}
            {[-0.075, 0.075].map((x, i) => (
              <group key={`leg-${x}`} ref={i === 0 ? legL : legR} position={[x, 0.62, 0]}>
                <mesh position={[0, -0.275, 0]} raycast={() => null}>
                  <capsuleGeometry args={[0.046, 0.33, 4, 12]} />
                  {skinLeg}
                </mesh>
              </group>
            ))}
            {/* Flared red dress */}
            <mesh position={[0, 0.85, 0]} raycast={() => null}>
              <cylinderGeometry args={[0.125, 0.33, 0.54, 26]} />
              <meshStandardMaterial color="#d93a63" roughness={0.62} />
            </mesh>
            {/* Golden hem */}
            <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <torusGeometry args={[0.318, 0.011, 8, 36]} />
              <meshBasicMaterial color="#ffd489" toneMapped={false} />
            </mesh>
            {/* Bodice */}
            <mesh position={[0, 1.1, 0]} raycast={() => null}>
              <capsuleGeometry args={[0.13, 0.1, 6, 18]} />
              <meshStandardMaterial color="#d93a63" roughness={0.62} />
            </mesh>
            {/* Golden waist sash */}
            <mesh position={[0, 1.035, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <torusGeometry args={[0.134, 0.018, 8, 28]} />
              <meshBasicMaterial color="#ffd489" toneMapped={false} />
            </mesh>
            {/* Inner arm reaches for Risab's hand */}
            <group ref={armL} position={[-0.155, 1.08, 0]} rotation={[0, 0, -0.62]}>
              <mesh position={[0, -0.16, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.044, 0.21, 4, 12]} />
                {skin}
              </mesh>
              <mesh position={[0, -0.335, 0]} raycast={() => null}>
                <sphereGeometry args={[0.06, 14, 12]} />
                {skin}
              </mesh>
            </group>
            {/* Outer arm (swings) with a little puff sleeve */}
            <group ref={armR} position={[0.155, 1.08, 0]} rotation={[0, 0, 0.3]}>
              <mesh position={[0, -0.16, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.044, 0.21, 4, 12]} />
                {skin}
              </mesh>
              <mesh position={[0, -0.335, 0]} raycast={() => null}>
                <sphereGeometry args={[0.06, 14, 12]} />
                {skin}
              </mesh>
              <mesh position={[0, 0.01, 0]} raycast={() => null}>
                <sphereGeometry args={[0.082, 14, 12]} />
                <meshStandardMaterial color="#d93a63" roughness={0.62} />
              </mesh>
            </group>
            <mesh position={[-0.15, 1.095, 0]} raycast={() => null}>
              <sphereGeometry args={[0.08, 14, 12]} />
              <meshStandardMaterial color="#d93a63" roughness={0.62} />
            </mesh>
            {/* Head */}
            <group ref={headRef} position={[0, 1.34, 0]}>
              <mesh position={[0, -0.19, 0]} raycast={() => null}>
                <cylinderGeometry args={[0.055, 0.065, 0.1, 12]} />
                {skin}
              </mesh>
              <mesh raycast={() => null}>
                <sphereGeometry args={[0.235, 28, 22]} />
                <meshStandardMaterial color={SKIN} roughness={0.62} />
              </mesh>
              {/* Long hair down the back and soft side strands */}
              <mesh position={[0, -0.22, 0.135]} raycast={() => null}>
                <capsuleGeometry args={[0.15, 0.36, 6, 18]} />
                <meshStandardMaterial color={HAIR_SOFT} roughness={0.72} />
              </mesh>
              {[-0.2, 0.2].map((x) => (
                <mesh key={`strand-${x}`} position={[x, -0.17, -0.03]} rotation={[0, 0, x > 0 ? 0.1 : -0.1]} raycast={() => null}>
                  <capsuleGeometry args={[0.043, 0.28, 4, 12]} />
                  <meshStandardMaterial color={HAIR_SOFT} roughness={0.72} />
                </mesh>
              ))}
              <mesh position={[0, 0.055, 0.04]} scale={[1.03, 0.98, 1.0]} raycast={() => null}>
                <sphereGeometry args={[0.252, 28, 22]} />
                <meshStandardMaterial color={HAIR_SOFT} roughness={0.72} />
              </mesh>
              <Fringe hairColor={HAIR_SOFT} />
              {/* A cute pink bow */}
              <group position={[0.135, 0.235, -0.055]} rotation={[0.1, 0, -0.4]}>
                {[-0.07, 0.07].map((x) => (
                  <mesh key={x} position={[x, 0, 0]} scale={[0.95, 0.78, 0.42]} raycast={() => null}>
                    <sphereGeometry args={[0.07, 16, 12]} />
                    <meshStandardMaterial color="#ff5d8f" roughness={0.5} />
                  </mesh>
                ))}
                <mesh scale={[1, 1, 0.7]} raycast={() => null}>
                  <sphereGeometry args={[0.036, 12, 10]} />
                  <meshStandardMaterial color="#ff8fb2" roughness={0.5} />
                </mesh>
              </group>
              <Face scale={0.98} blushOpacity={0.6} />
            </group>
          </>
        )}
      </group>
    </group>
  );
}

/**
 * Date night: the two of them walk hand in hand along a lantern-lit
 * rose-gold pier over a soft twilight sea, stop at the railing, and
 * fireworks open above the water.
 */
export default function Date3D({ stage, reduced, config, dateRef, onArrived }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compact = aspect < 0.85 || size.width < 720;

  const glow = useMemo(() => getGlowTexture(), []);
  const progressRef = useRef(0);
  const arrivedRef = useRef(false);
  const coupleRef = useRef(null);
  const swayRef = useRef(null);
  const heartRef = useRef(null);

  useEffect(() => {
    progressRef.current = 0;
    arrivedRef.current = false;
    if (dateRef) dateRef.current.progress = 0;
  }, [dateRef]);

  // Reduced motion: skip the walk and arrive right away.
  useEffect(() => {
    if (stage < 1 || !reduced) return undefined;
    progressRef.current = 1;
    if (dateRef) dateRef.current.progress = 1;
    let id;
    if (!arrivedRef.current) {
      arrivedRef.current = true;
      id = window.setTimeout(() => onArrived?.(), 700);
    }
    return () => window.clearTimeout(id);
  }, [stage, reduced, dateRef, onArrived]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;

    if (stage >= 1 && !arrivedRef.current && !reduced) {
      progressRef.current = Math.min(1, progressRef.current + dt / WALK_DURATION);
      if (progressRef.current >= 1) {
        arrivedRef.current = true;
        onArrived?.();
      }
    }

    const p = progressRef.current;
    if (dateRef) dateRef.current.progress = p;
    const ease = p * p * (3 - 2 * p);
    const z = THREE.MathUtils.lerp(DATE_WALK_START_Z, DATE_WALK_END_Z, ease);

    if (coupleRef.current) {
      coupleRef.current.position.z = z;
      // They always face the sea. The camera greets them from the sea side
      // and glides behind them for the fireworks, so no turn is needed.
      coupleRef.current.rotation.y = 0;
    }
    if (swayRef.current) {
      swayRef.current.position.x = reduced ? 0 : Math.sin(t * 0.7) * 0.016;
      swayRef.current.rotation.z = reduced || stage >= 2 ? 0 : Math.sin(t * 2.8) * (stage === 1 ? 0.022 : 0.012);
      if (reduced) swayRef.current.rotation.z = 0;
    }
    if (heartRef.current) {
      const pulse = reduced ? 1 : 1 + 0.16 * Math.sin(t * 2.4);
      heartRef.current.scale.set(0.34 * pulse, 0.34 * pulse, 1);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#ffc2d2', '#4a2140', 0.8]} />
      <directionalLight position={[-7, 9, -4]} intensity={1.15} color="#ffd9c8" />
      <directionalLight position={[2, 4, -10]} intensity={0.7} color="#ffccd8" />
      <directionalLight position={[6, 5, 12]} intensity={0.6} color="#ffb0a0" />
      <pointLight position={[0, 2.6, -2]} intensity={compact ? 6 : 9} distance={14} decay={2} color="#ffb585" />

      <SkyBackdrop />
      <Water reduced={reduced} fire={stage >= 2} />

      {/* Big soft rose moon */}
      <group position={compact ? [-7.5, 10.5, -70] : [-16, 12, -70]}>
        <sprite scale={[compact ? 9 : 11, compact ? 9 : 11, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#ff9fbd"
            transparent
            opacity={0.38}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <sprite scale={[compact ? 2.6 : 3.2, compact ? 2.6 : 3.2, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#fff0e2"
            transparent
            opacity={0.96}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      </group>

      {/* Warm wooden pier */}
      <mesh position={[0, -0.16, DECK_CENTER_Z]} raycast={() => null}>
        <boxGeometry args={[DECK_HALF_WIDTH * 2, 0.32, DECK_LENGTH]} />
        <meshStandardMaterial color="#422534" roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.005, DECK_CENTER_Z]} raycast={() => null}>
        <boxGeometry args={[DECK_HALF_WIDTH * 2 - 0.5, 0.02, DECK_LENGTH - 0.2]} />
        <meshStandardMaterial color="#7a4a5a" roughness={0.82} />
      </mesh>
      {/* Glowing rose-gold light strips along both edges */}
      {[-1, 1].map((side) => (
        <mesh key={`edge-${side}`} position={[side * (DECK_HALF_WIDTH - 0.08), 0.03, DECK_CENTER_Z]} raycast={() => null}>
          <boxGeometry args={[0.05, 0.02, DECK_LENGTH - 0.3]} />
          <meshBasicMaterial color="#ff9fbd" transparent opacity={0.85} toneMapped={false} />
        </mesh>
      ))}

      <Railing />
      <StringLights glow={glow} />
      <ShoreLights glow={glow} compact={compact} reduced={reduced} />
      <LoveLights glow={glow} compact={compact} reduced={reduced} />
      <FloatingPetals count={compact ? 10 : 18} reduced={reduced} />

      {[-1, 1].map((side) =>
        POST_Z.map((z, index) => (
          <LanternPost
            key={`${side}-${z}`}
            position={[side * (DECK_HALF_WIDTH - 0.14), 0, z]}
            glow={glow}
            lit={index % 2 === 0}
            compact={compact}
          />
        )),
      )}

      {/* The couple, holding hands */}
      <group ref={coupleRef} position={[0, 0, DATE_WALK_START_Z]}>
        <group ref={swayRef}>
          <group position={[-0.36, 0, 0]}>
            <Person variant="risab" stage={stage} reduced={reduced} phaseOffset={0} />
          </group>
          <group position={[0.36, 0, 0]}>
            <Person variant="chenu" stage={stage} reduced={reduced} phaseOffset={1.3} />
          </group>
          <sprite ref={heartRef} position={[0, 1.06, -0.2]} scale={[0.34, 0.34, 1]} raycast={() => null} renderOrder={4}>
            <spriteMaterial
              map={glow}
              color="#ff86ad"
              transparent
              opacity={0.85}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </sprite>
          <group position={[0, 2.7, 1.4]}>
            <pointLight intensity={compact ? 3 : 4} distance={6} decay={2} color="#ffc2b0" />
          </group>
        </group>
      </group>

      {/* Fireworks over the water */}
      <group position={[0, compact ? -2.0 : -0.6, -26]} scale={compact ? 2.2 : 2.0}>
        <Fireworks
          active={stage >= 2}
          bursts={reduced ? 4 : config.fireworkBursts}
          particlesPerBurst={reduced ? 70 : config.fireworkParticles}
          compact={compact}
          low={!config.bloom}
          pace={reduced ? 0.55 : 1}
        />
      </group>
    </group>
  );
}
