import type { PanelLayout } from "../../shared/model";
import type { PanelBorder } from "../../shared/panelEngineSchema";
import { layoutPolygon } from "./layoutPolygons";
export const borderNames: Record<PanelBorder["preset"], string> = {
  classic: "Classic",
  thin: "Thin",
  heavy: "Heavy",
  "rough-ink": "Rough Ink",
  "soft-graphic": "Soft Graphic",
  "paper-cut": "Paper Cut",
  borderless: "Borderless",
};
export function borderPreset(
  preset: PanelBorder["preset"],
  seed = 0,
): Partial<PanelLayout> {
  const widths = {
    classic: 6,
    thin: 2,
    heavy: 14,
    "rough-ink": 9,
    "soft-graphic": 6,
    "paper-cut": 8,
    borderless: 0,
  };
  const edge =
    (
      {
        "rough-ink": "ink",
        "paper-cut": "paper",
        "soft-graphic": "soft",
      } as const
    )[preset as "rough-ink" | "paper-cut" | "soft-graphic"] ?? "solid";
  return {
    borderWidth: widths[preset],
    borderColor: "#171717",
    border: {
      preset,
      seed,
      edge,
      enabled: preset !== "borderless",
      opacity: edge === "soft" ? 0.65 : 1,
      corner: preset === "soft-graphic" ? "round" : "miter",
      roughness: edge === "ink" ? 0.8 : edge === "paper" ? 0.35 : 0,
    },
  };
}
export function effectiveBorder(p: PanelLayout): PanelBorder {
  return (
    p.border ?? {
      preset: "classic",
      enabled: true,
      opacity: 1,
      corner: "miter",
      edge: "solid",
      roughness: 0,
      seed: 0,
    }
  );
}
export function borderPoints(p: PanelLayout): number[] {
  const border = effectiveBorder(p),
    polygon = layoutPolygon({ ...p, x: 0, y: 0 });
  let state = border.seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296 - 0.5;
  };
  return polygon.flatMap((a, i) => {
    const b = polygon[(i + 1) % polygon.length],
      dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy);
    if (length < 1e-8) return [];
    const count = border.roughness
      ? Math.max(1, Math.ceil(length / (border.edge === "paper" ? 28 : 12)))
      : 1;
    return Array.from({ length: count }, (_, j) => {
      const noise =
        border.edge === "paper"
          ? (j % 2 ? 0.4 : -0.4) + random() * 0.2
          : random();
      const offset = noise * border.roughness * Math.min(12, p.borderWidth);
      return [
        a.x + (dx * j) / count + (dy / length) * offset,
        a.y + (dy * j) / count - (dx / length) * offset,
      ];
    }).flat();
  });
}
