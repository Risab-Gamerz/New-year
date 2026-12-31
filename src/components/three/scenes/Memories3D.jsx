import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { PHOTOS } from '../../../lib/constants';

// Size the frame from the photo's own aspect ratio so portrait and landscape
// photos both show in full, with the same rose-gold border around them.
function frameDims(aspect = 1.51) {
  const safe = Math.min(1.6, Math.max(0.6, aspect));
  let photoH = 1.28;
  let photoW = photoH * safe;
  if (safe >= 1.15) {
    photoH = 1.1;
    photoW = Math.min(1.8, photoH * safe);
  }
  return {
    photoW,
    photoH,
    matW: photoW + 0.06,
    matH: photoH + 0.04,
    frameW: photoW + 0.28,
    frameH: photoH + 0.28,
    shadowW: photoW + 0.59,
    shadowH: photoH + 0.58,
  };
}

function PhotoFrame({ index, texture, base, aspect, compact, reduced, onOpen }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const hoveredRef = useRef(false);
  const scale = compact ? 0.72 : 1;
  const dims = useMemo(() => frameDims(aspect), [aspect]);

  useEffect(
    () => () => {
      if (hoveredRef.current) document.body.style.cursor = '';
    },
    [],
  );

  useFrame((state, delta) => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const t = state.clock.elapsedTime;
    const pointer = state.pointer;
    const hovered = hoveredRef.current;
    const damp = reduced ? 30 : 5.5;

    const bob = reduced ? 0 : Math.sin(t * 0.62 + index * 1.15) * 0.075;
    const targetY = base.position[1] + bob + (hovered ? 0.1 : 0) - (compact || reduced ? 0 : pointer.y * 0.04);
    outer.position.y = THREE.MathUtils.damp(outer.position.y, targetY, damp, delta);

    const parallax = compact || reduced ? 0 : 1;
    const tiltX = THREE.MathUtils.clamp(-pointer.y * 0.17 * parallax, -0.17, 0.17) + (hovered ? 0.045 : -0.015);
    const tiltY = THREE.MathUtils.clamp(pointer.x * 0.34 * parallax, -0.34, 0.34) + (hovered ? -base.rotationY * 0.12 : 0);
    inner.rotation.x = THREE.MathUtils.damp(inner.rotation.x, tiltX, reduced ? 30 : 6, delta);
    inner.rotation.y = THREE.MathUtils.damp(inner.rotation.y, tiltY, reduced ? 30 : 6, delta);
    inner.position.z = THREE.MathUtils.damp(inner.position.z, hovered ? 0.3 : 0, reduced ? 30 : 6, delta);

    const targetScale = scale * (hovered ? 1.075 : 1);
    const nextScale = THREE.MathUtils.damp(inner.scale.x, targetScale, reduced ? 30 : 7, delta);
    inner.scale.setScalar(nextScale);
  });

  const handleOver = (event) => {
    event.stopPropagation();
    if (!hoveredRef.current) {
      hoveredRef.current = true;
      document.body.style.cursor = 'pointer';
    }
  };
  const handleOut = () => {
    if (!hoveredRef.current) return;
    hoveredRef.current = false;
    document.body.style.cursor = '';
  };
  const handleClick = (event) => {
    event.stopPropagation();
    hoveredRef.current = false;
    document.body.style.cursor = '';
    onOpen(index);
  };

  return (
    <group ref={outerRef} position={base.position} rotation={[0, base.rotationY, 0]}>
      <group
        ref={innerRef}
        scale={0.001}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        {/* Soft depth shadow behind the frame */}
        <mesh position={[0, -0.07, -0.1]} raycast={() => null}>
          <planeGeometry args={[dims.shadowW, dims.shadowH]} />
          <meshBasicMaterial color="#010006" transparent opacity={0.45} depthWrite={false} />
        </mesh>

        {/* Rose-gold picture frame */}
        <RoundedBox args={[dims.frameW, dims.frameH, 0.1]} radius={0.07} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial
            color="#e2a871"
            metalness={0.62}
            roughness={0.26}
            emissive="#6e3c1e"
            emissiveIntensity={0.42}
          />
        </RoundedBox>

        {/* A slim inner gold line */}
        <mesh position={[0, 0, 0.052]} raycast={() => null}>
          <planeGeometry args={[dims.matW, dims.matH]} />
          <meshBasicMaterial color="#ffe3bd" transparent opacity={0.95} />
        </mesh>

        {/* The photograph */}
        <mesh position={[0, 0, 0.054]} raycast={() => null}>
          <planeGeometry args={[dims.photoW, dims.photoH]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>

        {/* Very soft glass sheen, kept light so the photos stay sharp and true to colour */}
        <mesh position={[0, 0, 0.058]} raycast={() => null}>
          <planeGeometry args={[dims.photoW, dims.photoH]} />
          <meshBasicMaterial color="#ffe9de" transparent opacity={0.035} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Floating 3D photo gallery. Replace the files in /public/images to show real photos.
 */
export default function Memories3D({ reduced, onOpenPhoto }) {
  const { size, gl } = useThree();
  const compact = size.width < 900 || size.width / Math.max(1, size.height) < 0.9;

  const textures = useTexture(PHOTOS.map((photo) => photo.src));

  useEffect(() => {
    const list = Array.isArray(textures) ? textures : [textures];
    const maxAnisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 4);
    list.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAnisotropy;
      texture.needsUpdate = true;
    });
  }, [textures, gl]);

  const layout = useMemo(() => {
    if (compact) {
      return [
        { position: [-0.84, 1.58, 0], rotationY: 0.12 },
        { position: [0.84, 1.58, 0.1], rotationY: -0.12 },
        { position: [-0.84, 0.02, 0.16], rotationY: 0.11 },
        { position: [0.84, 0.02, 0.16], rotationY: -0.11 },
        { position: [-0.84, -1.54, 0], rotationY: 0.12 },
        { position: [0.84, -1.54, 0.1], rotationY: -0.12 },
      ];
    }
    return [
      { position: [-3.95, 0.58, -1.35], rotationY: 0.42 },
      { position: [-2.38, -0.36, 0.1], rotationY: 0.24 },
      { position: [-0.8, 0.32, 0.72], rotationY: 0.08 },
      { position: [0.8, 0.32, 0.72], rotationY: -0.08 },
      { position: [2.38, -0.36, 0.1], rotationY: -0.24 },
      { position: [3.95, 0.58, -1.35], rotationY: -0.42 },
    ];
  }, [compact]);

  const textureList = Array.isArray(textures) ? textures : [textures];

  return (
    <group>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2.5, 4.5, 6]} intensity={2.3} color="#ffd9c4" />
      <directionalLight position={[-5, 1, 3]} intensity={1.2} color="#ff7fa8" />
      <pointLight position={[0, -2, 4]} intensity={18} color="#b38cff" distance={22} decay={2} />

      {layout.map((base, index) => (
        <PhotoFrame
          key={index}
          index={index}
          texture={textureList[index] || textureList[0]}
          aspect={PHOTOS[index]?.aspect}
          base={base}
          compact={compact}
          reduced={reduced}
          onOpen={onOpenPhoto}
        />
      ))}
    </group>
  );
}
