import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { seededRandom } from '../../three/textures';

const SPARK_VERTEX = /* glsl */ `
  uniform float uAge;
  uniform float uLife;
  uniform float uSpeed;
  uniform float uSize;
  uniform float uGravity;
  uniform float uPixelRatio;

  attribute vec3 aDir;
  attribute vec3 aColor;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = uAge;
    if (t < 0.0 || t > uLife) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      vColor = vec3(0.0);
      return;
    }

    // Fast burst that eases into a soft drift.
    float travel = (1.0 - exp(-2.3 * t)) / 2.3;
    vec3 p = position + aDir * (aSpeed * uSpeed * travel);
    p.y -= 0.5 * uGravity * t * t;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float fade = clamp(1.0 - t / uLife, 0.0, 1.0);
    float twinkle = 0.78 + 0.22 * sin(t * 34.0 + aSeed * 40.0);
    float flash = 1.0 + 1.4 * exp(-t * 10.0);

    vAlpha = pow(fade, 1.35) * twinkle * flash;
    vColor = aColor;

    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aSize * (1.0 - 0.4 * t / uLife) * (34.0 / max(1.0, -mv.z)) * uPixelRatio;
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = pow(max(0.0, 1.0 - 2.0 * d), 2.3);
    float core = smoothstep(0.22, 0.0, d);
    vec3 col = vColor * (0.95 + glow * 0.9 + core * 1.2);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

/**
 * A small reusable particle burst. Increment `trigger` to fire it.
 * Runs entirely on the GPU.
 */
export function SparkBurst({
  origin = [0, 0, 0],
  trigger = 0,
  count = 140,
  colorA = '#ffd27a',
  colorB = '#ff7ea8',
  speed = 4,
  size = 2.2,
  life = 1.9,
  gravity = 0.6,
  startOnMount = false,
}) {
  const pointsRef = useRef(null);
  const pendingRef = useRef(startOnMount);
  const startRef = useRef(null);
  const previousTrigger = useRef(trigger);
  const { gl } = useThree();

  const geometry = useMemo(() => {
    const rand = seededRandom(971 + count * 13 + Math.round(speed * 31));
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const ca = new THREE.Color(colorA);
    const cb = new THREE.Color(colorB);
    const col = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = origin[0] + (rand() - 0.5) * 0.12;
      positions[i * 3 + 1] = origin[1] + (rand() - 0.5) * 0.12;
      positions[i * 3 + 2] = origin[2] + (rand() - 0.5) * 0.12;

      const z = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - z * z));
      dirs[i * 3] = Math.cos(a) * s * 1.15;
      dirs[i * 3 + 1] = Math.sin(a) * s * 0.85;
      dirs[i * 3 + 2] = z;

      col.copy(ca).lerp(cb, rand());
      col.multiplyScalar(0.85 + rand() * 0.55);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      speeds[i] = 0.35 + rand() * 0.95;
      sizes[i] = 0.55 + rand() * 1.05;
      seeds[i] = rand();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...origin), speed * 1.4 + 2);
    return geo;
  }, [count, colorA, colorB, origin[0], origin[1], origin[2], speed]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uAge: { value: -1 },
          uLife: { value: life },
          uSpeed: { value: speed },
          uSize: { value: size },
          uGravity: { value: gravity },
          uPixelRatio: { value: 1 },
        },
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    material.uniforms.uLife.value = life;
    material.uniforms.uSpeed.value = speed;
    material.uniforms.uSize.value = size;
    material.uniforms.uGravity.value = gravity;
  }, [material, life, speed, size, gravity]);

  useEffect(() => {
    if (trigger !== previousTrigger.current) {
      previousTrigger.current = trigger;
      pendingRef.current = true;
    }
  }, [trigger]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const points = pointsRef.current;
    if (!points) return;
    if (pendingRef.current) {
      pendingRef.current = false;
      startRef.current = state.clock.elapsedTime;
      points.visible = true;
    }
    if (startRef.current === null) {
      points.visible = false;
      return;
    }
    const age = state.clock.elapsedTime - startRef.current;
    if (age > life) {
      points.visible = false;
      return;
    }
    points.visible = true;
    material.uniforms.uAge.value = age;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points ref={pointsRef} frustumCulled={false} visible={false} raycast={() => null}>
      <primitive object={geometry} attach="geometry" />
      <primitive object={material} attach="material" />
    </points>
  );
}

const FIREWORK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;

  attribute vec3 aOrigin;
  attribute vec3 aVelocity;
  attribute vec3 aColor;
  attribute float aBirth;
  attribute float aLife;
  attribute float aTrail;
  attribute float aGravity;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float age = uTime - aBirth;
    if (age < 0.0 || age > aLife) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      vColor = vec3(0.0);
      return;
    }

    // Trail layers sample the explosion at a slightly earlier moment.
    float t = max(0.0, age - aTrail);
    float travel = (1.0 - exp(-1.9 * t)) / 1.9;
    vec3 p = aOrigin + aVelocity * travel;
    p.y -= 0.5 * aGravity * t * t;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float fade = clamp(1.0 - age / aLife, 0.0, 1.0);
    float twinkle = 0.76 + 0.24 * sin(age * 38.0 + aSeed * 45.0);
    float flash = 1.0 + 1.3 * exp(-age * 7.0);
    float trailDim = 1.0 - clamp(aTrail * 2.6, 0.0, 0.55);

    vAlpha = pow(fade, 1.25) * twinkle * flash * trailDim;
    vColor = aColor * (0.85 + 0.35 * fade);

    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aSize * (1.0 - 0.25 * age / aLife) * (34.0 / max(1.0, -mv.z)) * uPixelRatio;
  }
`;

const FIREWORK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = pow(max(0.0, 1.0 - 2.0 * d), 2.0);
    float core = smoothstep(0.26, 0.0, d);
    vec3 col = vColor * (0.85 + glow * 0.85 + core * 1.35);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

const KINDS = {
  gold: { colors: ['#ffd27a', '#ffb347', '#fff0c2', '#ff9f5a'], speed: [2.2, 3.8], life: [1.8, 2.4], gravity: 1.2, ring: 0.18 },
  rose: { colors: ['#ff7ea8', '#ffb3c8', '#ffe0e8', '#ff5c8f'], speed: [2.0, 3.5], life: [1.9, 2.5], gravity: 1.3, ring: 0.15 },
  white: { colors: ['#ffffff', '#dfe4ff', '#b9a4ff', '#ffd9e6'], speed: [2.2, 3.8], life: [1.7, 2.3], gravity: 1.1, ring: 0.25 },
  willow: { colors: ['#ffd27a', '#ffe6ae', '#ffb86b', '#fff3d6'], speed: [1.5, 2.6], life: [2.25, 2.7], gravity: 2.2, ring: 0.0 },
  pink: { colors: ['#ff9fc4', '#ffd27a', '#ff6f9f', '#fff0f5'], speed: [2.1, 3.6], life: [1.8, 2.4], gravity: 1.25, ring: 0.1 },
};

const BURST_SPECS = [
  { x: -0.68, y: 0.6, z: -1.1, kind: 'gold' },
  { x: 0.62, y: 0.78, z: -1.8, kind: 'rose' },
  { x: -0.14, y: 0.92, z: -2.3, kind: 'white' },
  { x: 0.28, y: 0.5, z: -0.8, kind: 'willow' },
  { x: -0.84, y: 0.46, z: -1.6, kind: 'pink' },
  { x: 0.84, y: 0.48, z: -1.2, kind: 'gold' },
  { x: 0.02, y: 0.58, z: -2.0, kind: 'rose' },
  { x: -0.34, y: 0.86, z: -1.5, kind: 'willow' },
];

const FIREWORK_PERIOD = 8.0;

/** Layered, looping fireworks that run on the GPU with three trail samples per spark. */
export function Fireworks({ active = false, bursts = 8, particlesPerBurst = 110, compact = false, low = false, pace = 1 }) {
  const pointsRef = useRef(null);
  const startRef = useRef(null);
  const { gl } = useThree();
  const layers = low ? 2 : 3;
  const burstCount = Math.max(1, Math.min(bursts, BURST_SPECS.length));
  const specs = useMemo(() => {
    const chosen = BURST_SPECS.slice(0, burstCount);
    return chosen.map((spec, i) => ({
      ...spec,
      birth: (i / burstCount) * 5.0 + (i % 2) * 0.2,
      xWorld: spec.x * (compact ? 1.18 : 4.7),
      yWorld: (compact ? 2.45 : 1.05) + spec.y * (compact ? 1.05 : 2.4),
      zWorld: compact ? -0.8 + spec.z * 0.5 : -0.5 + spec.z,
      // Phone screens are narrow, so keep each burst compact and fully visible.
      speedScale: compact ? 0.62 : 0.72,
    }));
  }, [burstCount, compact]);

  const geometry = useMemo(() => {
    const total = burstCount * particlesPerBurst * layers;
    const origins = new Float32Array(total * 3);
    const velocities = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const births = new Float32Array(total);
    const lives = new Float32Array(total);
    const trails = new Float32Array(total);
    const gravities = new Float32Array(total);
    const sizes = new Float32Array(total);
    const seeds = new Float32Array(total);
    const rand = seededRandom(4242 + burstCount * 17 + particlesPerBurst * 3);
    const color = new THREE.Color();
    let ptr = 0;

    specs.forEach((spec, burstIndex) => {
      const kind = KINDS[spec.kind] || KINDS.gold;
      const palette = kind.colors.map((c) => new THREE.Color(c));
      const layerTrails = layers === 3 ? [0, 0.075, 0.15] : [0, 0.11];
      const layerSize = layers === 3 ? [1, 0.72, 0.5] : [1, 0.62];
      const speedScale = spec.speedScale || 1;

      for (let p = 0; p < particlesPerBurst; p += 1) {
        const z = rand() * 2 - 1;
        const angle = rand() * Math.PI * 2;
        const ring = Math.sqrt(Math.max(0, 1 - z * z));
        let dx = Math.cos(angle) * ring;
        let dy = Math.sin(angle) * ring * 0.82;
        let dz = z * 0.75;
        const maker = rand();
        if (maker < kind.ring) {
          // A flat ring inside the burst. Looks like a peony viewed from the side.
          dy *= 0.1;
          const len = Math.hypot(dx, dy, dz) || 1;
          dx /= len;
          dy /= len;
          dz /= len;
        } else {
          const len = Math.hypot(dx, dy, dz) || 1;
          dx /= len;
          dy /= len;
          dz /= len;
        }
        const sp = kind.speed[0] + (kind.speed[1] - kind.speed[0]) * Math.pow(rand(), 0.75);
        const life = kind.life[0] + (kind.life[1] - kind.life[0]) * rand();
        color.copy(palette[Math.floor(rand() * palette.length)]).multiplyScalar(0.9 + rand() * 0.5);
        const seed = rand();
        const sizeVar = 0.55 + rand() * 0.85;

        for (let layer = 0; layer < layers; layer += 1) {
          origins[ptr * 3] = spec.xWorld;
          origins[ptr * 3 + 1] = spec.yWorld;
          origins[ptr * 3 + 2] = spec.zWorld;
          velocities[ptr * 3] = dx * sp * speedScale;
          velocities[ptr * 3 + 1] = dy * sp * speedScale + (compact ? 0.12 : 0.25);
          velocities[ptr * 3 + 2] = dz * sp * speedScale * 0.6;
          colors[ptr * 3] = color.r;
          colors[ptr * 3 + 1] = color.g;
          colors[ptr * 3 + 2] = color.b;
          births[ptr] = spec.birth + burstIndex * 0.0;
          lives[ptr] = life;
          trails[ptr] = layerTrails[layer];
          gravities[ptr] = kind.gravity;
          sizes[ptr] = sizeVar * layerSize[layer];
          seeds[ptr] = seed;
          ptr += 1;
        }
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(origins, 3));
    geo.setAttribute('aOrigin', new THREE.BufferAttribute(origins, 3));
    geo.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aBirth', new THREE.BufferAttribute(births, 1));
    geo.setAttribute('aLife', new THREE.BufferAttribute(lives, 1));
    geo.setAttribute('aTrail', new THREE.BufferAttribute(trails, 1));
    geo.setAttribute('aGravity', new THREE.BufferAttribute(gravities, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, -1.5), 14);
    return geo;
  }, [specs, burstCount, particlesPerBurst, layers]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 2.5 },
          uPixelRatio: { value: 1 },
        },
        vertexShader: FIREWORK_VERTEX,
        fragmentShader: FIREWORK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    if (!active) {
      startRef.current = null;
      if (pointsRef.current) pointsRef.current.visible = false;
    }
  }, [active]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state) => {
    const points = pointsRef.current;
    if (!points) return;
    if (!active) {
      points.visible = false;
      return;
    }
    if (startRef.current === null) startRef.current = state.clock.elapsedTime;
    const elapsed = state.clock.elapsedTime - startRef.current;
    points.visible = true;
    material.uniforms.uTime.value = (elapsed * pace) % FIREWORK_PERIOD;
    material.uniforms.uSize.value = compact ? 5.0 : 4.4;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points ref={pointsRef} frustumCulled={false} visible={false} raycast={() => null}>
      <primitive object={geometry} attach="geometry" />
      <primitive object={material} attach="material" />
    </points>
  );
}
