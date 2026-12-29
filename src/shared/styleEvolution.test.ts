import { expect, it } from "vitest";
import { newResource } from "./resourceSchema";
import {
  activeStyleExamples,
  mergeStyleResult,
  styleResourceChanges,
} from "./styleEvolution";

it("keeps reference priorities and rejects unknown images or mismatched identities in chat results", () => {
  const file = newResource("style", "pencil");
  if (file.kind !== "style") throw Error("Expected style");
  file.definition.exampleAssetIds = ["additional", "archived", "primary"];
  file.definition.referenceNotes = {
    primary: { role: "faces", take: "", ignore: "", status: "primary" },
    archived: { role: "color", take: "", ignore: "", status: "archived" },
  };
  expect(activeStyleExamples(file.definition)).toEqual([
    "primary",
    "additional",
  ]);
  expect(() =>
    mergeStyleResult(file, {
      ...file,
      definition: { ...file.definition, id: "other" },
    }),
  ).toThrow();
  expect(() => mergeStyleResult(file, file)).toThrow();
});

it("rejects reference annotations that do not belong to an image in the style", () => {
  const file = newResource("style", "pencil");
  if (file.kind !== "style") throw Error("Expected style");
  file.definition.referenceNotes = {
    missing: { role: "general", take: "", ignore: "", status: "primary" },
  };
  expect(() =>
    mergeStyleResult(newResource("style", "pencil"), file),
  ).toThrow();
});

it("shows image replacements in comparisons without exposing base64 data", () => {
  const before = newResource("style", "pencil"),
    after = newResource("style", "pencil");
  before.images = [{ id: "same-id", dataUrl: "data:image/png;base64,AAAA" }];
  after.images = [{ id: "same-id", dataUrl: "data:image/png;base64,BBBB" }];
  const diff = styleResourceChanges(before, after);
  expect(diff).toContain("same-id");
  expect(diff).not.toContain("base64");
});
