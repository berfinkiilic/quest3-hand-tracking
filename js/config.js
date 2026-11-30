export const CONFIG = Object.freeze({
  scaleDenominator: 70,
  eyeHeightM: 1.60,
  walkMps: 0.85,
  turnDegPerSec: 45,
  pinchPress: 0.24,
  pinchRelease: 0.34,
  ambiguityMargin: 0.07,
  staleMs: 200,
  cameraInferenceHz: 30,
  maxDeltaSeconds: 0.05,
  spawn: { x: 0, z: 5, yaw: 0 },
  // Optional GLB/GLTF, relative to index.html. Null keeps the built-in scene only.
  modelURL: null,
  // 'physical-model-m' = miniature in meters; 'full-size-m' = actual meters;
  // 'physical-model-mm' = miniature in millimeters; 'full-size-mm' = actual mm.
  modelUnits: 'physical-model-m',
  modelOffsetM: { x: 0, y: 0, z: 0 },
  hideDemoOnModelLoad: false,
});
