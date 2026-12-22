import type { Rect, Variant } from "../../shared/model";
export function coverFit(
  image: { width: number; height: number },
  frame: Rect,
  crop: Variant["crop"],
): Rect {
  const scale =
    Math.max(frame.width / image.width, frame.height / image.height) *
    Math.max(1, Math.min(20, crop.scale));
  const width = image.width * scale,
    height = image.height * scale;
  return {
    x: Math.min(
      frame.x,
      Math.max(
        frame.x + frame.width - width,
        frame.x + (frame.width - width) / 2 + crop.offsetX,
      ),
    ),
    y: Math.min(
      frame.y,
      Math.max(
        frame.y + frame.height - height,
        frame.y + (frame.height - height) / 2 + crop.offsetY,
      ),
    ),
    width,
    height,
  };
}
