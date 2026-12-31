import * as THREE from 'three';

let glowTexture = null;
let petalTexture = null;

/** Soft radial glow used for sprites, lights and particles. */
export function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.34, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.11)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  glowTexture.needsUpdate = true;
  return glowTexture;
}

/** Hand-painted rose petal for the drifting instanced petals. */
export function getPetalTexture() {
  if (petalTexture) return petalTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-0.45);

  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.bezierCurveTo(-46, 30, -42, -28, -8, -54);
  ctx.bezierCurveTo(-2, -58, 2, -58, 8, -54);
  ctx.bezierCurveTo(42, -28, 46, 30, 0, 54);
  ctx.closePath();

  const g = ctx.createLinearGradient(0, 54, 0, -56);
  g.addColorStop(0, 'rgba(128, 22, 72, 0.96)');
  g.addColorStop(0.38, 'rgba(236, 78, 128, 0.98)');
  g.addColorStop(0.78, 'rgba(255, 156, 186, 0.98)');
  g.addColorStop(1, 'rgba(255, 230, 238, 0.95)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  // Soft veins and a highlight.
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-0.45);
  ctx.strokeStyle = 'rgba(255, 225, 235, 0.32)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.quadraticCurveTo(-4, 0, 0, -46);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, 30);
  ctx.quadraticCurveTo(-16, 2, -22, -20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 30);
  ctx.quadraticCurveTo(16, 2, 22, -20);
  ctx.stroke();
  const hl = ctx.createRadialGradient(-10, -20, 0, -10, -20, 26);
  hl.addColorStop(0, 'rgba(255,255,255,0.35)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(-40, -50, 60, 60);
  ctx.restore();

  petalTexture = new THREE.CanvasTexture(canvas);
  petalTexture.colorSpace = THREE.SRGBColorSpace;
  petalTexture.needsUpdate = true;
  return petalTexture;
}

/** Small deterministic pseudo random generator. */
export function seededRandom(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
