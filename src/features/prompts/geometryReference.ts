import type { Asset, Project } from "../../shared/model";
import { geometrySignature, panelSafety } from "../pages/panelSafety";
import { layoutPolygon } from "../pages/layoutPolygons";
export function attachGeometryReference(
  project: Project,
  frameId: string,
  asset: Asset,
): Project {
  if (!project.frames[frameId]) throw Error("Кадр не найден");
  const p = structuredClone(project);
  p.assets[asset.id] = {
    ...asset,
    geometryFor: { frameId, signature: geometrySignature(project, frameId) },
  };
  p.frames[frameId].geometryReferenceId = asset.id;
  return p;
}
export async function createGeometryReference(
  project: Project,
  frameId: string,
): Promise<Asset | null> {
  const { panel, occluders, safeArea } = panelSafety(project, frameId);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(panel.width);
  canvas.height = Math.ceil(panel.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Не удалось создать схему геометрии");
  const polygon = (p: typeof panel) => {
    ctx.beginPath();
    layoutPolygon(p).forEach((point, i) => {
      if (!i) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
  };
  ctx.fillStyle = "#484950";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-panel.x, -panel.y);
  polygon(panel);
  ctx.fillStyle = "#f2f1e9";
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = "#de8e48";
  for (const other of occluders) {
    polygon(other);
    ctx.fill();
  }
  if (safeArea) {
    ctx.fillStyle = "#8bd2ab";
    ctx.fillRect(safeArea.x, safeArea.y, safeArea.width, safeArea.height);
  }
  ctx.restore();
  ctx.font = `${Math.max(10, Math.min(20, canvas.width / 35))}px Arial`;
  ctx.fillStyle = "#111111";
  ctx.fillText("GEOMETRY ONLY — DO NOT COPY GUIDES", 8, 24);
  ctx.fillText(
    "Green: safe. Orange: overlap. Dark: crop.",
    8,
    canvas.height - 12,
  );
  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error("Схема геометрии не создана");
    return await window.comics.importImage({
      name: `geometry-${frameId}.png`,
      bytes: new Uint8Array(await blob.arrayBuffer()),
    });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
