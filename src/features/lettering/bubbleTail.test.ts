import { expect, it } from "vitest";
import { bubbleTail } from "./bubbleTail";

it.each([
  [{ x: 100, y: -70 }, "top"],
  [{ x: 100, y: 140 }, "bottom"],
  [{ x: -80, y: 30 }, "left"],
  [{ x: 300, y: 30 }, "right"],
] as const)("attaches outside the text box towards %o", (tip, side) => {
  const tail = bubbleTail(200, 60, tip)!;
  expect(tail.side).toBe(side);
  expect(
    Math.hypot(
      tail.points[0] - tail.points[4],
      tail.points[1] - tail.points[5],
    ),
  ).toBeLessThanOrEqual(24);
  const anchor = {
    x: (tail.points[0] + tail.points[4]) / 2,
    y: (tail.points[1] + tail.points[5]) / 2,
  };
  expect(
    Math.hypot(tail.points[2] - anchor.x, tail.points[3] - anchor.y),
  ).toBeLessThanOrEqual(36.001);
  expect(
    (tail.points[2] - anchor.x) * (tip.y - anchor.y) -
      (tail.points[3] - anchor.y) * (tip.x - anchor.x),
  ).toBeCloseTo(0);
  const [ax, ay, , , bx, by] = tail.points;
  if (side === "top" || side === "bottom") {
    expect(ay).toBe(side === "top" ? 0 : 60);
    expect(by).toBe(ay);
  } else {
    expect(ax).toBe(side === "left" ? 0 : 200);
    expect(bx).toBe(ax);
  }
});

it("hides internal tails and keeps corner attachments off rounded corners", () => {
  expect(bubbleTail(200, 60, { x: 100, y: 30 })).toBeUndefined();
  const corner = bubbleTail(200, 60, { x: -100, y: -100 })!;
  expect(corner.points.every(Number.isFinite)).toBe(true);
  const tiny = bubbleTail(8, 8, { x: 20, y: 4 })!;
  expect(tiny.points[1]).toBeGreaterThan(0);
  expect(tiny.points[5]).toBeLessThan(8);
});
