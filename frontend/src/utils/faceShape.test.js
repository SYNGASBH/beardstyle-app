import { classifyFaceShape } from './faceShape';

// Builds a 468-point FaceMesh array with only the landmarks the classifier reads.
// Widths are centred on x=0.5; y grows downwards like MediaPipe's normalised coords.
function face({ height = 0.7, forehead = 0.48, cheeks = 0.5, jaw = 0.48, jawY = 0.6, cheekTilt = 0 }) {
  const lm = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const top = 0.1;
  lm[10] = { x: 0.5, y: top, z: 0 };
  lm[152] = { x: 0.5, y: top + height, z: 0 };
  lm[54] = { x: 0.5 - forehead / 2, y: 0.2, z: 0 };
  lm[284] = { x: 0.5 + forehead / 2, y: 0.2, z: 0 };
  lm[234] = { x: 0.5 - cheeks / 2, y: 0.4, z: 0 };
  lm[454] = { x: 0.5 + cheeks / 2, y: 0.4 + cheekTilt, z: 0 };
  lm[172] = { x: 0.5 - jaw / 2, y: jawY, z: 0 };
  lm[397] = { x: 0.5 + jaw / 2, y: jawY, z: 0 };
  return lm;
}

test.each([
  ['rectangular: face much longer than wide', face({ height: 0.82 }), 'rectangular'],
  ['diamond: cheekbones widest', face({ forehead: 0.4, jaw: 0.4 }), 'diamond'],
  ['triangle: jaw widest', face({ forehead: 0.45, jaw: 0.55 }), 'triangle'],
  ['round: short face, soft jaw, even widths', face({ height: 0.6, jawY: 0.5 }), 'round'],
  ['square: sharp jaw, even widths', face({ height: 0.7, jawY: 0.7 }), 'square'],
  ['oval: none of the distinctive patterns', face({ jaw: 0.4, forehead: 0.48, jawY: 0.6 }), 'oval'],
])('%s', (_label, landmarks, expected) => {
  expect(classifyFaceShape(landmarks)).toBe(expected);
});

test('returns null when the head is tilted, instead of guessing', () => {
  expect(classifyFaceShape(face({ cheekTilt: 0.05 }))).toBeNull();
});

test('small tilt within tolerance still classifies', () => {
  expect(classifyFaceShape(face({ cheekTilt: 0.02 }))).not.toBeNull();
});

test('always returns one of the supported shapes', () => {
  const allowed = ['oval', 'round', 'square', 'rectangular', 'diamond', 'triangle', null];
  for (let h = 0.5; h <= 0.9; h += 0.05) {
    for (let j = 0.35; j <= 0.6; j += 0.05) {
      expect(allowed).toContain(classifyFaceShape(face({ height: h, jaw: j })));
    }
  }
});
