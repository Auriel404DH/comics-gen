import { it, expect } from "vitest";
import { panelContour, insidePanel, cutContour } from "./panelContour";
import { panelLayoutSchema } from "../../shared/projectSchema";
it("uses the polygon contour for hit testing, including transparent cut corners", () => {
  const panel = { shape: "polygon" as const, points: cutContour(0) };
  expect(insidePanel(panel, 0.5, 0.5)).toBe(true);
  expect(insidePanel(panel, 0.005, 0.005)).toBe(false);
  expect(insidePanel(panel, 0.995, 0.005)).toBe(false);
  expect(insidePanel(panel, -0.1, 0.5)).toBe(false);
  expect(panelContour(panel)).toEqual(panel.points);
  expect(insidePanel({ shape: "ellipse" }, 0.01, 0.01)).toBe(false);
  expect(insidePanel({ shape: "rectangle" }, 0.01, 0.01)).toBe(true);
});
it("keeps all generated contours normalized and rejects points outside the frame", () => {
  for (let seed = 0; seed < 8; seed++) {
    const r = {
      x: 20,
      y: 20,
      width: 500,
      height: 600,
      shape: "polygon",
      points: cutContour(seed),
      borderWidth: 5,
      borderColor: "#fff",
      zIndex: 0,
    };
    expect(panelLayoutSchema.safeParse(r).success).toBe(true);
    expect(
      panelLayoutSchema.safeParse({
        ...r,
        points: [{ x: -1, y: 0 }, ...r.points],
      }).success,
    ).toBe(false);
  }
});
