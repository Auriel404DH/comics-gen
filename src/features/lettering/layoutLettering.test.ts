import { it, expect } from "vitest";
import { defaultStyle } from "../../shared/model";
import {
  fitLettering,
  layoutLettering,
  textOverflows,
} from "./layoutLettering";
it("gives dialogue a movable tail but no box to sound effects", () => {
  const result = layoutLettering(
    [
      { id: "t1", kind: "dialogue", text: "Hello" },
      { id: "t2", kind: "caption", text: "Later" },
      { id: "t3", kind: "sfx", text: "BOOM" },
    ],
    defaultStyle(),
    { x: 0, y: 0, width: 500, height: 800 },
  );
  expect(result).toHaveLength(3);
  expect(result[0].sourceTextId).toBe("t1");
  expect(result[0].tail).toBeDefined();
  expect(result[1].tail).toBeUndefined();
  expect(result[2].style.background).toBe("transparent");
  expect(
    layoutLettering([{ id: "e", kind: "sfx", text: "" }], defaultStyle(), {
      x: 0,
      y: 0,
      width: 500,
      height: 800,
    }),
  ).toHaveLength(0);
});

it("fits short dialogue to its text in a shallow panel and keeps a short tail", () => {
  const frame = { x: 0, y: 0, width: 1016, height: 171 };
  const [short, long] = layoutLettering(
    [
      { id: "short", kind: "dialogue", text: "Nice catch." },
      { id: "long", kind: "dialogue", text: "The tailor's shop is next door." },
    ],
    defaultStyle(),
    frame,
  );
  expect(short.rect.width).toBeLessThan(0.3);
  expect(short.rect.width).toBeLessThan(long.rect.width);
  expect(textOverflows(short, frame)).toBe(false);
  expect(
    (short.tail!.y - short.rect.y - short.rect.height) * frame.height,
  ).toBeLessThanOrEqual(30);
  const old = {
    ...short,
    rect: { x: 0.8, y: 0.8, width: 0.78, height: 0.23 },
    tail: { x: 0.1, y: 0.1 },
  };
  const fitted = fitLettering(old, frame);
  expect(fitted.x + fitted.width).toBeLessThanOrEqual(1);
  expect(fitted.y + fitted.height).toBeLessThanOrEqual(1);
  expect(old.tail).toEqual({ x: 0.1, y: 0.1 });
});

it("wraps multiline and long words without declaring clipped text to fit", () => {
  const frame = { x: 0, y: 0, width: 250, height: 600 };
  const [text] = layoutLettering(
    [
      {
        id: "t",
        kind: "dialogue",
        text: "First line\nSupercalifragilisticexpialidocious\nLast line",
      },
    ],
    defaultStyle(),
    frame,
  );
  expect(text.rect.width).toBeLessThanOrEqual(0.84);
  expect(textOverflows(text, frame)).toBe(false);
  expect(
    textOverflows({ ...text, rect: { ...text.rect, height: 0.01 } }, frame),
  ).toBe(true);
});
