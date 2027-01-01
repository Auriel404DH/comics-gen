import { expect, it } from "vitest";
import { combineSolutionImages } from "./solutionImport";
it("matches one separate image automatically and multiple images by exact filename", () => {
  const raw = {
    schemaVersion: 1,
    kind: "solution",
    definition: { id: "one", name: "Inset", referenceAssetIds: ["ref"] },
    references: [{ id: "ref", filename: "original.png" }],
  };
  const dataUrl = "data:image/png;base64,AAAA";
  expect(
    combineSolutionImages(raw, [{ filename: "picked.png", dataUrl }]).images,
  ).toEqual([{ id: "ref", dataUrl }]);
  const multi = {
    ...raw,
    definition: { ...raw.definition, referenceAssetIds: ["ref", "other"] },
    references: [...raw.references, { id: "other", filename: "other.png" }],
  };
  expect(() =>
    combineSolutionImages(multi, [
      { filename: "wrong.png", dataUrl },
      { filename: "other.png", dataUrl },
    ]),
  ).toThrow("original.png");
  expect(
    combineSolutionImages(multi, [
      { filename: "other.png", dataUrl },
      { filename: "original.png", dataUrl },
    ]).images.map((image) => image.id),
  ).toEqual(["ref", "other"]);
});
