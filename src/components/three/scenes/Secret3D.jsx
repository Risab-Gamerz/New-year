import { Sparkles } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import GlowingHeart from '../GlowingHeart';

/**
 * Calm final scene: a quiet starry sky and one small heart that follows
 * Chenu's cursor (or finger) and sparkles when she touches it.
 */
export default function Secret3D({ reduced, onHeartPoke }) {
  const { size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const compact = size.width < 900 || aspect < 0.9;
  const shortLandscape = size.height < 560 && aspect > 1.35;

  const heartPos = shortLandscape ? [0, 2.05, 0.6] : compact ? [0, 1.82, 0.6] : [0, 1.62, 0.6];
  const scale = shortLandscape ? 0.46 : compact ? 0.52 : 0.66;

  return (
    <group>
      <ambientLight intensity={0.55} />
      <pointLight position={[0, 2.4, 4]} intensity={compact ? 18 : 26} color="#ffb9c9" distance={16} decay={2} />

      <GlowingHeart
        position={heartPos}
        scale={scale}
        interactive
        onPoke={onHeartPoke}
        reduced={reduced}
        glow={1.1}
        spin={false}
        bob={0.055}
        sparkCount={compact ? 60 : 90}
      />

      <Sparkles
        count={compact ? 26 : 50}
        scale={compact ? [4, 3, 2] : [8, 5, 3]}
        position={[0, shortLandscape ? 1.9 : 1.4, 0.4]}
        size={compact ? 2.2 : 3}
        speed={reduced ? 0 : 0.22}
        opacity={0.55}
        color="#ffe1c0"
        noise={0.4}
      />
    </group>
  );
}
