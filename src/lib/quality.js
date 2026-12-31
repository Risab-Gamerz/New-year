export const QUALITY_PRESETS = {
  high: {
    stars: 2600,
    petals: 34,
    specialStars: 20,
    bloom: true,
    dpr: [1, 1.75],
    orbiters: 2200,
    fireworkParticles: 170,
    fireworkBursts: 8,
    sparkCount: 180,
  },
  medium: {
    stars: 1500,
    petals: 20,
    specialStars: 16,
    bloom: true,
    dpr: [1, 1.35],
    orbiters: 1200,
    fireworkParticles: 150,
    fireworkBursts: 7,
    sparkCount: 130,
  },
  low: {
    stars: 800,
    petals: 10,
    specialStars: 12,
    bloom: false,
    dpr: [0.85, 1],
    orbiters: 600,
    fireworkParticles: 90,
    fireworkBursts: 6,
    sparkCount: 90,
  },
};

const ORDER = ['low', 'medium', 'high'];

export function getInitialQuality() {
  if (typeof window === 'undefined') return 'medium';
  const requested = new URLSearchParams(window.location.search).get('quality');
  if (requested && ORDER.includes(requested)) return requested;

  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const mobile = coarse || width < 820;

  if (mobile) {
    // Mid-range phones get bloom and a balanced particle count.
    return cores >= 6 && memory >= 6 ? 'medium' : 'low';
  }
  return cores <= 4 || memory <= 4 ? 'medium' : 'high';
}

export function nextLowerQuality(current) {
  const index = ORDER.indexOf(current);
  return index > 0 ? ORDER[index - 1] : current;
}
