export type ComparisonPoint = { x: number; y: number };
export type ComparisonSize = { width: number; height: number };
export type ComparisonRegion = ComparisonPoint & ComparisonSize;

export function comparisonPan(
  pan: ComparisonPoint,
  zoom: number,
  aspect: number,
  viewport: ComparisonSize,
) {
  const vertical = viewport.height / (viewport.width * aspect);
  const constrain = (value: number, available: number) =>
    zoom <= available
      ? (available - zoom) / 2
      : Math.max(available - zoom, Math.min(0, value));
  return { x: constrain(pan.x, 1), y: constrain(pan.y, vertical) };
}
export function comparisonPoint(
  point: ComparisonPoint,
  pan: ComparisonPoint,
  zoom: number,
  aspect: number,
  viewport: ComparisonSize,
) {
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  return {
    x: clamp((point.x / viewport.width - pan.x) / zoom),
    y: clamp((point.y / (viewport.width * aspect) - pan.y) / zoom),
  };
}
export function comparisonRegion(
  start: ComparisonPoint,
  end: ComparisonPoint,
): ComparisonRegion {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  };
}
export function focusComparisonRegion(
  region: ComparisonRegion,
  aspect: number,
  viewport: ComparisonSize,
) {
  const vertical = viewport.height / (viewport.width * aspect);
  const zoom = Math.max(
    0.1,
    Math.min(4, 0.9 / region.width, (0.9 * vertical) / region.height),
  );
  return {
    zoom,
    pan: comparisonPan(
      {
        x: 0.5 - (region.x + region.width / 2) * zoom,
        y: vertical / 2 - (region.y + region.height / 2) * zoom,
      },
      zoom,
      aspect,
      viewport,
    ),
  };
}
