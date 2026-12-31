import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture } from '../../../three/textures';
import { Fireworks } from '../particles';

export const DATE_WALK_START_Z = 2;
export const DATE_WALK_END_Z = -13.6;
export const DATE_FRONT_RAIL_Z = -15.6;
const WALK_DURATION = 7.5;
const POST_Z = [5, 1, -3, -7, -11, -15];
const DECK_HALF_WIDTH = 2.8;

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
    vec3 col = mix(vec3(0.03, 0.065, 0.16), vec3(0.012, 0.03, 0.085), far);

    // Soft horizon glow where the sea meets the sky.
    col += vec3(0.09, 0.07, 0.2) * smoothstep(30.0, 95.0, depth) * 0.75;

    // Slow wave stripes that drift toward the shore.
    float wave = sin(vWorld.x * 0.55 + sin(depth * 0.32 + uTime * 0.7) * 1.5 + depth * 0.85 - uTime * 1.1);
    float streaks = smoothstep(0.78, 1.0, wave);
    col += vec3(0.16, 0.22, 0.42) * streaks * (0.35 + 0.65 * far) * 0.5;

    // Tiny moonlit sparkles.
    vec2 cell = floor(vec2(vWorld.x * 1.4, depth * 1.4 + uTime * 0.45));
    col += vec3(0.45, 0.52, 0.8) * step(0.987, hash(cell)) * 0.55;

    // Warm reflections of the fireworks on the water.
    float spread = smoothstep(46.0, 8.0, abs(vWorld.x));
    float ripples = 0.5 + 0.5 * sin(depth * 1.9 - uTime * 1.8 + vWorld.x * 0.7);
    vec3 fireCol = mix(vec3(1.0, 0.5, 0.72), vec3(1.0, 0.78, 0.42), 0.5 + 0.5 * sin(uTime * 0.6 + depth * 0.18));
    col += fireCol * uFire * spread * ripples * 0.24;

    gl_FragColor = vec4(col, 1.0);
  }
`;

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
    for (let z = 6; z >= DATE_FRONT_RAIL_Z; z -= 2.15) list.push(z);
    return list;
  }, []);

  return (
    <group raycast={() => null}>
      {[1.02, 0.56].map((y) => (
        <mesh key={`front-rail-${y}`} position={[0, y, DATE_FRONT_RAIL_Z]} raycast={() => null}>
          <boxGeometry args={[DECK_HALF_WIDTH * 2 - 0.24, 0.07, 0.08]} />
          <meshStandardMaterial color="#1a1528" roughness={0.5} metalness={0.45} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (DECK_HALF_WIDTH - 0.12), 0, 0]}>
          <mesh position={[0, 1.02, (6 + DATE_FRONT_RAIL_Z) / 2]} raycast={() => null}>
            <boxGeometry args={[0.08, 0.08, 6 - DATE_FRONT_RAIL_Z]} />
            <meshStandardMaterial color="#1a1528" roughness={0.5} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.56, (6 + DATE_FRONT_RAIL_Z) / 2]} raycast={() => null}>
            <boxGeometry args={[0.05, 0.05, 6 - DATE_FRONT_RAIL_Z]} />
            <meshStandardMaterial color="#1a1528" roughness={0.5} metalness={0.45} />
          </mesh>
          {sidePosts.map((z) => (
            <mesh key={z} position={[0, 0.5, z]} raycast={() => null}>
              <boxGeometry args={[0.06, 1.0, 0.06]} />
              <meshStandardMaterial color="#1a1528" roughness={0.5} metalness={0.45} />
            </mesh>
          ))}
        </group>
      ))}
      {[-2.1, -1.05, 0, 1.05, 2.1].map((x) => (
        <mesh key={`front-${x}`} position={[x, 0.5, DATE_FRONT_RAIL_Z]} raycast={() => null}>
          <boxGeometry args={[0.06, 1.0, 0.06]} />
          <meshStandardMaterial color="#1a1528" roughness={0.5} metalness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function LanternPost({ position, glow, lit, compact }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.3, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.045, 0.065, 2.6, 8]} />
        <meshStandardMaterial color="#221a30" roughness={0.6} metalness={0.35} />
      </mesh>
      <mesh position={[0, 2.68, 0]} raycast={() => null}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshBasicMaterial color="#ffe0b0" toneMapped={false} />
      </mesh>
      <sprite position={[0, 2.68, 0]} scale={[1.4, 1.4, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#ffab62"
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      {lit && <pointLight position={[0, 2.5, 0]} intensity={compact ? 5 : 7} distance={8.5} decay={2} color="#ffb570" />}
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
        size={0.34}
        sizeAttenuation
        color="#ffd6a8"
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

/**
 * A small stylized figure. `variant` picks Risab or Chenu, including their
 * clothes from the photos (navy shirt, red dress). The inner arm holds the
 * partner's hand; the outer limbs swing while they walk.
 */
function Person({ variant, stage, reduced, phaseOffset }) {
  const isRisab = variant === 'risab';
  const legL = useRef(null);
  const legR = useRef(null);
  const armL = useRef(null);
  const armR = useRef(null);
  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const walking = stage === 1 && !reduced;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);
    const swing = walking ? Math.sin(t * 5.4 + phaseOffset) * 0.5 : 0;
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (bodyRef.current) {
      bodyRef.current.position.y = walking
        ? Math.abs(Math.sin(t * 5.4 + phaseOffset)) * 0.035
        : reduced
          ? 0
          : Math.sin(t * 1.5 + phaseOffset) * 0.012;
    }
    // Outer arms swing, the hand-holding arms stay joined.
    if (isRisab) {
      if (armL.current) armL.current.rotation.x = -swing * 0.7;
      if (armR.current) armR.current.rotation.x = 0;
    } else {
      if (armR.current) armR.current.rotation.x = -swing * 0.7;
      if (armL.current) armL.current.rotation.x = 0;
    }
    if (headRef.current) {
      const tilt = stage >= 2 ? (isRisab ? -0.1 : 0.12) : 0;
      headRef.current.rotation.z = THREE.MathUtils.damp(headRef.current.rotation.z, tilt, 2.4, dt);
    }
  });

  const skin = <meshStandardMaterial color="#d9a173" roughness={0.7} />;

  return (
    <group>
      <group ref={bodyRef}>
        {isRisab ? (
          <>
            {[-0.1, 0.1].map((x, i) => (
              <group key={x} ref={i === 0 ? legL : legR} position={[x, 0.86, 0]}>
                <mesh position={[0, -0.42, 0]} raycast={() => null}>
                  <capsuleGeometry args={[0.075, 0.66, 4, 10]} />
                  <meshStandardMaterial color="#161b33" roughness={0.75} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 1.16, 0]} raycast={() => null}>
              <capsuleGeometry args={[0.17, 0.4, 6, 14]} />
              <meshStandardMaterial color="#22305e" roughness={0.65} />
            </mesh>
            <group ref={armL} position={[-0.24, 1.4, 0]}>
              <mesh position={[0, -0.26, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.055, 0.42, 4, 10]} />
                <meshStandardMaterial color="#22305e" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.52, 0]} raycast={() => null}>
                <sphereGeometry args={[0.06, 10, 10]} />
                {skin}
              </mesh>
            </group>
            <group ref={armR} position={[0.24, 1.4, 0]} rotation={[0, 0, 0.32]}>
              <mesh position={[0, -0.26, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.055, 0.42, 4, 10]} />
                <meshStandardMaterial color="#22305e" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.52, 0]} raycast={() => null}>
                <sphereGeometry args={[0.06, 10, 10]} />
                {skin}
              </mesh>
            </group>
            <group ref={headRef} position={[0, 1.64, 0]}>
              <mesh raycast={() => null}>
                <sphereGeometry args={[0.16, 20, 16]} />
                <meshStandardMaterial color="#d9a173" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.055, 0.045]} scale={[1.03, 0.92, 1]} raycast={() => null}>
                <sphereGeometry args={[0.17, 20, 16]} />
                <meshStandardMaterial color="#141019" roughness={0.8} />
              </mesh>
              {[-0.055, 0.055].map((x) => (
                <mesh key={x} position={[x, 0.0, -0.148]} raycast={() => null}>
                  <sphereGeometry args={[0.018, 8, 8]} />
                  <meshBasicMaterial color="#1a1016" />
                </mesh>
              ))}
            </group>
          </>
        ) : (
          <>
            {[-0.08, 0.08].map((x, i) => (
              <group key={x} ref={i === 0 ? legL : legR} position={[x, 0.7, 0]}>
                <mesh position={[0, -0.35, 0]} raycast={() => null}>
                  <capsuleGeometry args={[0.05, 0.5, 4, 10]} />
                  <meshStandardMaterial color="#d9a173" roughness={0.7} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 1.02, 0]} raycast={() => null}>
              <cylinderGeometry args={[0.13, 0.35, 0.8, 20]} />
              <meshStandardMaterial color="#c8264a" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.32, 0]} raycast={() => null}>
              <capsuleGeometry args={[0.135, 0.16, 6, 14]} />
              <meshStandardMaterial color="#c8264a" roughness={0.7} />
            </mesh>
            <group ref={armL} position={[-0.2, 1.36, 0]} rotation={[0, 0, -0.35]}>
              <mesh position={[0, -0.25, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.045, 0.4, 4, 10]} />
                {skin}
              </mesh>
              <mesh position={[0, -0.5, 0]} raycast={() => null}>
                <sphereGeometry args={[0.055, 10, 10]} />
                {skin}
              </mesh>
            </group>
            <group ref={armR} position={[0.21, 1.36, 0]} rotation={[0, 0, 0.26]}>
              <mesh position={[0, -0.25, 0]} raycast={() => null}>
                <capsuleGeometry args={[0.045, 0.4, 4, 10]} />
                {skin}
              </mesh>
              <mesh position={[0, -0.5, 0]} raycast={() => null}>
                <sphereGeometry args={[0.055, 10, 10]} />
                {skin}
              </mesh>
            </group>
            <group ref={headRef} position={[0, 1.52, 0]}>
              <mesh raycast={() => null}>
                <sphereGeometry args={[0.15, 20, 16]} />
                <meshStandardMaterial color="#d9a173" roughness={0.65} />
              </mesh>
              <mesh position={[0, 0.05, 0.04]} scale={[1.03, 0.94, 1]} raycast={() => null}>
                <sphereGeometry args={[0.163, 20, 16]} />
                <meshStandardMaterial color="#18121c" roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.2, 0.13]} raycast={() => null}>
                <capsuleGeometry args={[0.11, 0.34, 4, 10]} />
                <meshStandardMaterial color="#18121c" roughness={0.8} />
              </mesh>
              {[-0.05, 0.05].map((x) => (
                <mesh key={x} position={[x, 0.0, -0.138]} raycast={() => null}>
                  <sphereGeometry args={[0.017, 8, 8]} />
                  <meshBasicMaterial color="#1a1016" />
                </mesh>
              ))}
            </group>
          </>
        )}
      </group>
    </group>
  );
}

/**
 * Date night: the two of them walk hand in hand along a lantern-lit pier
 * over the sea, stop at the railing, and fireworks open above the water.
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
      const targetRot = stage === 0 ? Math.PI : 0;
      coupleRef.current.rotation.y = THREE.MathUtils.damp(coupleRef.current.rotation.y, targetRot, reduced ? 30 : 3.2, dt);
    }
    if (swayRef.current && !reduced) {
      swayRef.current.position.x = Math.sin(t * 0.7) * 0.018;
    }
    if (heartRef.current) {
      const pulse = reduced ? 1 : 1 + 0.16 * Math.sin(t * 2.4);
      heartRef.current.scale.set(0.3 * pulse, 0.3 * pulse, 1);
    }
  });

  return (
    <group>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#243a7a', '#1a1024', 0.55]} />
      <directionalLight position={[-7, 9, -4]} intensity={1.15} color="#b8c8ff" />
      <pointLight position={[0, 2.6, -2]} intensity={compact ? 6 : 9} distance={13} decay={2} color="#ffb877" />

      <Water reduced={reduced} fire={stage >= 2} />

      {/* Moon over the sea */}
      <group position={compact ? [-4.5, 11.5, -46] : [-11, 14, -48]}>
        <sprite scale={[compact ? 4 : 6, compact ? 4 : 6, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#9fb8ff"
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <sprite scale={[0.95, 0.95, 1]} raycast={() => null}>
          <spriteMaterial
            map={glow}
            color="#f4f6ff"
            transparent
            opacity={0.95}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      </group>

      {/* Wooden pier */}
      <mesh position={[0, -0.16, -5]} raycast={() => null}>
        <boxGeometry args={[DECK_HALF_WIDTH * 2, 0.32, 22.4]} />
        <meshStandardMaterial color="#35262a" roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.005, -5]} raycast={() => null}>
        <boxGeometry args={[DECK_HALF_WIDTH * 2 - 0.5, 0.02, 22.2]} />
        <meshStandardMaterial color="#4a3234" roughness={0.9} />
      </mesh>

      <Railing />
      <StringLights glow={glow} />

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
          <group position={[-0.44, 0, 0]}>
            <Person variant="risab" stage={stage} reduced={reduced} phaseOffset={0} />
          </group>
          <group position={[0.44, 0, 0]}>
            <Person variant="chenu" stage={stage} reduced={reduced} phaseOffset={1.3} />
          </group>
          <sprite ref={heartRef} position={[0.02, 1.0, -0.12]} scale={[0.3, 0.3, 1]} raycast={() => null} renderOrder={4}>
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
        </group>
      </group>

      {/* Fireworks over the water */}
      <group position={[0, compact ? 1.7 : 1.15, -27]} scale={compact ? 1.55 : 1.9}>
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
