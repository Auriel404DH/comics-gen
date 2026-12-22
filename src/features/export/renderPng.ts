import type { SceneDescription } from "../editor/buildScene";
import type { Rect } from "../../shared/model";
import { drawScene, resolveImages } from "../editor/drawScene";
export async function renderPng(
  scene: SceneDescription,
  region: Rect,
  height: 1920 | 3840,
): Promise<Uint8Array> {
  const images = await resolveImages(scene);
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  document.body.appendChild(container);
  const stage = drawScene(container, scene, images);
  try {
    const blob = await stage.toBlob({
      x: region.x,
      y: region.y,
      width: region.width,
      height: region.height,
      pixelRatio: height / 1920,
      mimeType: "image/png",
    });
    if (!blob) throw Error("PNG не создан");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    stage.destroy();
    container.remove();
  }
}
