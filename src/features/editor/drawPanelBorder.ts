import Konva from "konva";
import type { PanelLayout } from "../../shared/model";
import { borderPoints, effectiveBorder } from "../pages/panelBorder";
export function drawPanelBorder(group: Konva.Group, panel: PanelLayout) {
  const border = effectiveBorder(panel);
  if (!border.enabled || !panel.borderWidth) return;
  group.add(
    new Konva.Line({
      points: borderPoints(panel),
      closed: true,
      stroke: panel.borderColor,
      strokeWidth: panel.borderWidth * 2,
      opacity: border.opacity,
      lineJoin: border.corner,
      listening: false,
      name: "panel-border",
    }),
  );
  if (border.edge === "soft")
    group.add(
      new Konva.Line({
        points: borderPoints(panel),
        closed: true,
        stroke: panel.borderColor,
        strokeWidth: panel.borderWidth * 1.5,
        opacity: border.opacity * 0.3,
        lineJoin: border.corner,
        listening: false,
        name: "panel-border",
      }),
    );
}
