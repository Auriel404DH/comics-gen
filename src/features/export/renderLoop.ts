import type { SceneDescription } from "../editor/buildScene";
import { drawScene, resolveImages } from "../editor/drawScene";
import { animateScene } from "../animation/animateScene";
import type Konva from "konva";

export async function createLoopRenderer(
  scene: SceneDescription,
  width: number,
  height: number,
  transparent: boolean,
) {
  const content = structuredClone(scene);
  if (content.panels.length !== 1) throw Error("Выберите один кадр");
  if (transparent) content.background = "rgba(0,0,0,0)";
  const images = await resolveImages(content);
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  document.body.appendChild(container);
  const stage = drawScene(container, content, images);
  if (transparent) {
    const panel = stage.findOne(".panel") as Konva.Group;
    const overflow = stage.findOne(".panel-overflow") as Konva.Group;
    overflow.clipFunc(panel.clipFunc());
  }
  const region = content.panels[0].rect;
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  return {
    render(time: number) {
      animateScene(stage, content, time);
      const source = stage.toCanvas({
        x: region.x,
        y: region.y,
        width: region.width,
        height: region.height,
        pixelRatio: height / region.height,
      });
      const ctx = output.getContext("2d")!;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(source, 0, 0, width, height);
      source.width = source.height = 0;
      return new Uint8Array(ctx.getImageData(0, 0, width, height).data);
    },
    dispose() {
      stage.destroy();
      container.remove();
      output.width = output.height = 0;
    },
  };
}
