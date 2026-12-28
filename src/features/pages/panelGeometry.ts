import type { Frame, PanelLayout } from "../../shared/model";
export function cropGeometry(p: PanelLayout): string {
  return JSON.stringify({
    width: p.width,
    height: p.height,
    shape: p.shape,
    points: p.points,
    path: p.path,
  });
}
export function preserveCropBasis(frame: Frame, panel: PanelLayout) {
  const basis = cropGeometry(panel);
  for (const v of frame.variants) v.cropBasis ??= basis;
}
