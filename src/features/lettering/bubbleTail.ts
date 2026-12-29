export function bubbleTail(
  width: number,
  height: number,
  tip: { x: number; y: number },
) {
  if (tip.x >= 0 && tip.x <= width && tip.y >= 0 && tip.y <= height) return;
  const dx = tip.x - width / 2,
    dy = tip.y - height / 2;
  const horizontal = Math.abs(dx) / width > Math.abs(dy) / height;
  const verticalSide = dy < 0 ? "top" : "bottom";
  const side = horizontal ? (dx < 0 ? "left" : "right") : verticalSide;
  const edge = horizontal ? height : width;
  const radius = Math.min(35, height * 0.35, width * 0.35);
  const base = Math.min(24, Math.max(0, edge - 2 * radius) * 0.6);
  const along = horizontal
    ? height / 2 + (dy * (width / 2)) / Math.abs(dx)
    : width / 2 + (dx * (height / 2)) / Math.abs(dy);
  const center = Math.max(
    radius + base / 2,
    Math.min(edge - radius - base / 2, along),
  );
  const fixed = horizontal ? (dx < 0 ? 0 : width) : dy < 0 ? 0 : height;
  const anchor = horizontal ? { x: fixed, y: center } : { x: center, y: fixed };
  const length = Math.hypot(tip.x - anchor.x, tip.y - anchor.y);
  const scale = Math.min(1, 36 / length);
  const end = {
    x: anchor.x + (tip.x - anchor.x) * scale,
    y: anchor.y + (tip.y - anchor.y) * scale,
  };
  const points = horizontal
    ? [fixed, center - base / 2, end.x, end.y, fixed, center + base / 2]
    : [center - base / 2, fixed, end.x, end.y, center + base / 2, fixed];
  return { side, points };
}
