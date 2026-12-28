import type { Project, Variant } from "../../shared/model";
import { cropGeometry } from "../pages/panelGeometry";
import { panelAppearance } from "../pages/panelLayout";
export function currentCropBasis(
  p: Project,
  frameId: string,
): string | undefined {
  const page = p.pages.find((s) => s.frameIds.includes(frameId));
  return page ? cropGeometry(panelAppearance(page, frameId)) : undefined;
}
function active(p: Project, id: string) {
  const f = p.frames[id],
    v = f?.variants.find((v) => v.id === f.activeVariantId);
  if (!v) throw Error("Активный вариант не найден");
  return v;
}
export function updateCrop(
  project: Project,
  frameId: string,
  patch: Partial<Variant["crop"]>,
): Project {
  const p = structuredClone(project),
    v = active(p, frameId);
  v.cropHistory = [
    ...(v.cropHistory ?? []),
    { crop: structuredClone(v.crop), basis: v.cropBasis },
  ].slice(-20);
  v.crop = { ...v.crop, ...patch };
  v.cropBasis = currentCropBasis(p, frameId);
  return p;
}
export function confirmCrop(project: Project, frameId: string): Project {
  return updateCrop(project, frameId, {});
}
export function restoreCrop(project: Project, frameId: string): Project {
  const p = structuredClone(project),
    v = active(p, frameId),
    previous = v.cropHistory?.pop();
  if (!previous) throw Error("Предыдущее кадрирование отсутствует");
  v.crop = previous.crop;
  v.cropBasis = previous.basis;
  return p;
}
