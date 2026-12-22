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
    // Render at the same origin as a full page, then crop integer pixels.
    // Redrawing a translated region changes interpolation on some GPUs.
    const ratio = height / 1920;
    const full = stage.toCanvas({ pixelRatio: ratio });
    const output = document.createElement("canvas");
    output.width = Math.round(region.width * ratio);
    output.height = Math.round(region.height * ratio);
    output
      .getContext("2d")!
      .drawImage(
        full,
        Math.round(region.x * ratio),
        Math.round(region.y * ratio),
        output.width,
        output.height,
        0,
        0,
        output.width,
        output.height,
      );
    const blob = await new Promise<Blob | null>((resolve) =>
      output.toBlob(resolve, "image/png"),
    );
    full.width = 0;
    full.height = 0;
    output.width = 0;
    output.height = 0;
    if (!blob) throw Error("PNG не создан");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    stage.destroy();
    container.remove();
  }
}
