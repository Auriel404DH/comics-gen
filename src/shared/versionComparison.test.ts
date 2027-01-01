import { expect, it } from "vitest";
import {
  comparisonPan,
  comparisonPoint,
  comparisonRegion,
  focusComparisonRegion,
} from "./versionComparison";

it("keeps common pan inside a tall image and centers a smaller image", () => {
  const size = { width: 500, height: 400 };
  expect(comparisonPan({ x: -9, y: -9 }, 2, 1.6, size)).toEqual({
    x: -1,
    y: -1.5,
  });
  expect(comparisonPan({ x: 9, y: 9 }, 0.25, 1.6, size)).toEqual({
    x: 0.375,
    y: 0.125,
  });
});
it("projects a selected screen area into shared image coordinates after zoom and pan", () => {
  const viewport = { width: 500, height: 400 };
  const pan = { x: -0.5, y: -0.25 };
  const start = comparisonPoint({ x: 0, y: 0 }, pan, 2, 1.6, viewport);
  const end = comparisonPoint({ x: 250, y: 200 }, pan, 2, 1.6, viewport);
  expect(comparisonRegion(end, start)).toEqual({
    x: 0.25,
    y: 0.125,
    width: 0.25,
    height: 0.125,
  });
  expect(comparisonPoint({ x: -900, y: 9999 }, pan, 2, 1.6, viewport)).toEqual({
    x: 0,
    y: 1,
  });
});
it("fits the same normalized area on both versions without distorting image proportions", () => {
  const region = { x: 0.2, y: 0.3, width: 0.4, height: 0.2 };
  const result = focusComparisonRegion(region, 1.6, {
    width: 500,
    height: 400,
  });
  expect(result.zoom).toBeCloseTo(2.25);
  expect(result.pan.x).toBeCloseTo(-0.4);
  expect(result.pan.y).toBeCloseTo(-0.65);
});
