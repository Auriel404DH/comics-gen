import { it, expect } from "vitest";
import { defaultStyle } from "../../shared/model";
import { layoutLettering } from "./layoutLettering";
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
