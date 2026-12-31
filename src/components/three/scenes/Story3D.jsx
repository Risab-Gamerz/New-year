import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { getGlowTexture, seededRandom } from '../../../three/textures';

// Bundled by Vite and resolved against this module, so the 3D text font
// also loads when the site is served from a GitHub Pages subfolder.
const CINZEL_FONT_URL = new URL('../../../assets/fonts/Cinzel.ttf', import.meta.url).href;

const CONNECTOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CONNECTOR_FRAGMENT = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    float head = smoothstep(uProgress + 0.015, uProgress - 0.06, vUv.x);
    float flow = 0.7 + 0.3 * sin(vUv.x * 46.0 - uTime * 6.0);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 1.0, vUv.x));
    float ring = 0.85 + 0.15 * sin(vUv.y * 12.566 + uTime * 2.4);
    gl_FragColor = vec4(col * (1.1 + 0.75 * flow), head * (0.42 + 0.42 * flow) * ring);
  }
`;

function GalaxyDust({ count, compact, reduced }) {
  const groupRef = useRef(null);
  const glow = useMemo(() => getGlowTexture(), []);

  const geometry = useMemo(() => {
    const rand = seededRandom(424242);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cInner = new THREE.Color('#ffd08a');
    const cMid = new THREE.Color('#ff6f9f');
    const cOuter = new THREE.Color('#7a6bff');
    const c = new THREE.Color();
    const sx = compact ? 0.46 : 1;
    const sz = compact ? 0.58 : 1;
    const sy = compact ? 0.72 : 1;

    for (let i = 0; i < count; i += 1) {
      const branch = i % 3;
      const r = Math.pow(rand(), 0.62);
      const radius = 0.5 + r * 5.6;
      const angle = r * 4.6 + branch * ((Math.PI * 2) / 3) + (rand() - 0.5) * 0.55;
      positions[i * 3] = (Math.cos(angle) * radius + (rand() - 0.5) * 0.55) * sx;
      positions[i * 3 + 1] = ((rand() - 0.5) * 0.36 * (1 - r * 0.45) + Math.sin(angle * 2) * 0.14) * sy;
      positions[i * 3 + 2] = (Math.sin(angle) * radius * 0.62 + (rand() - 0.5) * 0.55) * sz;

      c.copy(cInner).lerp(cMid, Math.min(1, r * 1.7));
      if (r > 0.4) c.lerp(cOuter, Math.min(1, (r - 0.4) / 0.6) * 0.85);
      const brightness = 0.55 + rand() * 0.6;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count, compact]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    if (groupRef.current && !reduced) groupRef.current.rotation.y += delta * 0.035;
  });

  return (
    <group position={[0, 0.1, -2.5]} rotation={[-0.42, 0, 0.08]}>
      <group ref={groupRef}>
        <points geometry={geometry} frustumCulled={false} raycast={() => null}>
          <pointsMaterial
            map={glow}
            size={compact ? 0.085 : 0.075}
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
    </group>
  );
}

function StoryStar({ starRef, color, label, compact, labelVisible }) {
  const glow = useMemo(() => getGlowTexture(), []);
  return (
    <group ref={starRef}>
      <sprite scale={[compact ? 1.0 : 1.55, compact ? 1.0 : 1.55, 1]} raycast={() => null} renderOrder={4}>
        <spriteMaterial
          map={glow}
          color={color}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <sprite scale={[compact ? 0.42 : 0.6, compact ? 0.42 : 0.6, 1]} raycast={() => null} renderOrder={5}>
        <spriteMaterial
          map={glow}
          color="#fff8f0"
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <mesh raycast={() => null}>
        <ringGeometry args={[compact ? 0.2 : 0.27, compact ? 0.212 : 0.285, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {label && (
        <Text
          font={CINZEL_FONT_URL}
          fontSize={compact ? 0.15 : 0.2}
          letterSpacing={0.12}
          color={color}
          anchorX="center"
          anchorY="middle"
          position={[0, compact ? -0.34 : -0.45, 0.1]}
          visible={labelVisible}
          fillOpacity={0.95}
          outlineWidth={0.006}
          outlineColor="#0a0418"
          outlineOpacity={0.65}
          raycast={() => null}
        >
          {label}
        </Text>
      )}
    </group>
  );
}

/**
 * Story scene: two stars, a growing galaxy and a golden thread of light
 * that connects Risab and Chenu. The second chapter reveals their names in 3D.
 */
export default function Story3D({ chapter, reduced, config }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compact = size.width < 900 || aspect < 0.9;

  const starARef = useRef(null);
  const starBRef = useRef(null);
  const namesRef = useRef(null);
  const beadRef = useRef(null);
  const progressRef = useRef(0);

  const stars = useMemo(() => {
    if (compact) {
      return {
        a0: new THREE.Vector3(-1.02, 0.36, 0.4),
        b0: new THREE.Vector3(1.02, -0.3, 0.4),
        a1: new THREE.Vector3(-0.62, 0.22, 0.4),
        b1: new THREE.Vector3(0.62, -0.12, 0.4),
        control: new THREE.Vector3(0, 0.8, 0.25),
      };
    }
    return {
      a0: new THREE.Vector3(-2.55, 0.48, 0.3),
      b0: new THREE.Vector3(2.55, -0.36, 0.3),
      a1: new THREE.Vector3(-0.95, 0.2, 0.4),
      b1: new THREE.Vector3(0.95, -0.12, 0.4),
      control: new THREE.Vector3(0, 1.0, 0.2),
    };
  }, [compact]);

  const curve = useMemo(
    () => new THREE.QuadraticBezierCurve3(stars.a1, stars.control, stars.b1),
    [stars],
  );

  const tubeGeometry = useMemo(() => {
    const geo = new THREE.TubeGeometry(curve, 72, compact ? 0.026 : 0.036, 8, false);
    return geo;
  }, [curve, compact]);

  const connectorMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#ffbd72') },
          uColorB: { value: new THREE.Color('#ff7fae') },
        },
        vertexShader: CONNECTOR_VERTEX,
        fragmentShader: CONNECTOR_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  useEffect(
    () => () => {
      tubeGeometry.dispose();
      connectorMaterial.dispose();
    },
    [tubeGeometry, connectorMaterial],
  );

  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  const glow = useMemo(() => getGlowTexture(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const a = starARef.current;
    const b = starBRef.current;

    if (a && b) {
      tmpA.copy(chapter === 1 ? stars.a1 : stars.a0);
      tmpB.copy(chapter === 1 ? stars.b1 : stars.b0);
      if (!reduced) {
        tmpA.y += Math.sin(t * 0.9) * 0.045;
        tmpB.y += Math.sin(t * 0.9 + 2.1) * 0.045;
      }
      const k = reduced ? 1 : 1 - Math.exp(-delta * 2.0);
      a.position.lerp(tmpA, k);
      b.position.lerp(tmpB, k);
      if (!reduced) {
        a.rotation.z = t * 0.2;
        b.rotation.z = -t * 0.18;
      }
    }

    // Golden thread grows from Risab's star to Chenu's star.
    const target = chapter === 1 ? 1 : 0;
    if (target === 0) progressRef.current = 0;
    else progressRef.current = reduced ? 1 : Math.min(1, progressRef.current + delta * 0.52);
    const p = progressRef.current;
    connectorMaterial.uniforms.uProgress.value = p;
    connectorMaterial.uniforms.uTime.value = reduced ? 0 : t;

    if (beadRef.current) {
      const show = chapter === 1 && p < 0.995 && !reduced;
      beadRef.current.visible = show;
      if (show) {
        curve.getPoint(Math.min(1, p), beadRef.current.position);
        const s = 0.55 + 0.08 * Math.sin(t * 9);
        beadRef.current.scale.set(s, s, 1);
      }
    }

    if (namesRef.current) {
      const reveal = chapter === 1 && p > 0.62 ? 1 : 0.001;
      const next = THREE.MathUtils.damp(namesRef.current.scale.x, reveal, reduced ? 25 : 3.6, delta);
      namesRef.current.scale.setScalar(next);
      namesRef.current.visible = next > 0.01;
    }
  });

  // Cinzel is a wide display face, so the stacked mobile name uses a smaller size
  // to stay inside the narrow view with comfortable margins.
  const nameSize = compact ? 0.45 : aspect < 1.55 ? 0.68 : 0.8;

  return (
    <group>
      <ambientLight intensity={0.4} />

      <GalaxyDust count={Math.min(1500, config.orbiters)} compact={compact} reduced={reduced} />

      {/* Soft warm glow at the heart of the galaxy */}
      <sprite position={[0, 0.1, -3.2]} scale={[9, 7, 1]} raycast={() => null}>
        <spriteMaterial
          map={glow}
          color="#5a2bd8"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      <StoryStar starRef={starARef} color="#ffc07a" label="Risab" compact={compact} labelVisible={chapter === 0} />
      <StoryStar starRef={starBRef} color="#ff7fae" label="Chenu" compact={compact} labelVisible={chapter === 0} />

      {/* Golden connection */}
      <mesh geometry={tubeGeometry} raycast={() => null} visible={chapter === 1 || progressRef.current > 0}>
        <primitive object={connectorMaterial} attach="material" />
      </mesh>
      <sprite ref={beadRef} visible={false} raycast={() => null} renderOrder={6}>
        <spriteMaterial
          map={glow}
          color="#fff0c9"
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Elegant 3D typography */}
      <group ref={namesRef} scale={0.001}>
        <group position={[0, compact ? -1.32 : -1.2, 0.45]}>
          <Text
            font={CINZEL_FONT_URL}
            fontSize={nameSize}
            letterSpacing={compact ? 0.035 : 0.055}
            lineHeight={1.02}
            maxWidth={compact ? 3.25 : 11.8}
            textAlign="center"
            color="#ffe9df"
            outlineWidth={compact ? 0.007 : 0.01}
            outlineColor="#ff4f8f"
            outlineOpacity={0.58}
            outlineBlur={compact ? 0.017 : 0.026}
            anchorX="center"
            anchorY="middle"
            raycast={() => null}
          >
            {compact ? 'Chandrani\n& Risab' : 'Chandrani & Risab'}
          </Text>
        </group>
      </group>
    </group>
  );
}
