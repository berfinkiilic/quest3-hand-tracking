export const toModel = (worldMeters, denominator) => worldMeters / denominator;
export const toWorld = (modelMeters, denominator) => modelMeters * denominator;
export function assetToWorldFactor(units, denominator) {
  switch (units) {
    case 'physical-model-m': return denominator;
    case 'physical-model-mm': return denominator / 1000;
    case 'full-size-m': return 1;
    case 'full-size-mm': return 0.001;
    default: throw new Error(`Unknown model units: ${units}`);
  }
}
// Only estimated-floor mode uses a height calibration; never scale XR poses.
export function floorOffset(referenceType, eyeHeightM, firstViewerY) {
  return referenceType === 'local-floor' ? 0 : eyeHeightM - firstViewerY;
}
