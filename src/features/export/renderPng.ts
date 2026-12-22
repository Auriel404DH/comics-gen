import type { SceneDescription } from "../editor/buildScene";
import type { Rect } from "../../shared/model";
import { drawScene, resolveImages } from "../editor/drawScene";
export function createPngRenderer() {
  let full: HTMLCanvasElement | undefined,
    key = "";
  return {
    async render(
      scene: SceneDescription,
      region: Rect,
      height: 1920 | 3840,
    ): Promise<Uint8Array> {
      const next = JSON.stringify(scene) + "|" + height,
        ratio = height / 1920;
      if (!full || key !== next) {
        if (full) {
          full.width = 0;
          full.height = 0;
        }
        const images = await resolveImages(scene);
        const container = document.createElement("div");
        container.style.position = "fixed";
        container.style.left = "-10000px";
        document.body.appendChild(container);
        const stage = drawScene(container, scene, images);
        try {
          full = stage.toCanvas({ pixelRatio: ratio });
          key = next;
        } finally {
          stage.destroy();
          container.remove();
        }
      }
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
      try {
        const blob = await new Promise<Blob | null>((resolve) =>
          output.toBlob(resolve, "image/png"),
        );
        if (!blob) throw Error("PNG не создан");
        return new Uint8Array(await blob.arrayBuffer());
      } finally {
        output.width = 0;
        output.height = 0;
      }
    },
    dispose() {
      if (full) {
        full.width = 0;
        full.height = 0;
      }
      full = undefined;
      key = "";
    },
  };
}
export async function renderPng(
  scene: SceneDescription,
  region: Rect,
  height: 1920 | 3840,
) {
  const renderer = createPngRenderer();
  try {
    return await renderer.render(scene, region, height);
  } finally {
    renderer.dispose();
  }
}
