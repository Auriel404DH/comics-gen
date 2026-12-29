import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { newResource, resourceFileSchema } from "./resourceSchema";
import {
  characterForStyle,
  characterVariantFile,
  mergeCharacterVariant,
} from "./characterVariants";

function fixture() {
  const file = newResource("character", "sunset");
  if (file.kind !== "character") throw Error("Expected character");
  file.definition.description = "Shared identity";
  file.definition.styleVariants = [
    {
      id: "pencil",
      styleId: "graphite",
      styleName: "Graphite",
      description: "Broken pencil marks",
      referenceAssetIds: ["pencil-ref"],
      continuityRules: [],
      negativeRules: [],
    },
    {
      id: "paper",
      styleId: "cutout",
      styleName: "Cutout",
      description: "Paper shapes",
      referenceAssetIds: ["paper-ref"],
      continuityRules: [],
      negativeRules: [],
    },
  ];
  file.images = [
    { id: "pencil-ref", dataUrl: "data:image/png;base64,AAAA" },
    { id: "paper-ref", dataUrl: "data:image/png;base64,BBBB" },
  ];
  return file;
}
it("exports only the selected variant and reconnects omitted images without replacing common identity", () => {
  const file = fixture(),
    exported = characterVariantFile(file, "pencil");
  if (exported.kind !== "character") throw Error("Expected character");
  expect(exported.images.map((image) => image.id)).toEqual(["pencil-ref"]);
  exported.definition.description = "Unrequested common identity change";
  exported.definition.styleVariants![0].description = "More graphite texture";
  const { images: _images, ...result } = exported;
  const merged = mergeCharacterVariant(file, "pencil", result);
  if (merged.kind !== "character") throw Error("Expected character");
  expect(merged.definition.description).toBe("Shared identity");
  expect(merged.definition.styleVariants![0].description).toBe(
    "More graphite texture",
  );
  expect(merged.definition.styleVariants![1]).toEqual(
    file.definition.styleVariants![1],
  );
  expect(merged.images).toEqual(file.images);
});
it("rejects updates for a different style and unknown image IDs", () => {
  const file = fixture(),
    incoming = characterVariantFile(file, "pencil");
  if (incoming.kind !== "character") throw Error("Expected character");
  incoming.definition.styleVariants![0].styleId = "different";
  expect(() => mergeCharacterVariant(file, "pencil", incoming)).toThrow();
  incoming.definition.styleVariants![0].styleId = "graphite";
  incoming.definition.styleVariants![0].referenceAssetIds = ["missing"];
  expect(() => mergeCharacterVariant(file, "pencil", incoming)).toThrow();
});
it("resolves only the current style while preserving neutral backward compatibility", () => {
  const file = fixture();
  expect(characterForStyle(file.definition, "cutout")!.description).toContain(
    "Paper shapes",
  );
  expect(
    characterForStyle(file.definition, "cutout")!.referenceAssetIds,
  ).toEqual(["paper-ref"]);
  expect(characterForStyle(file.definition, "unknown")!.description).toBe(
    "Shared identity",
  );
  const duplicate = structuredClone(file);
  duplicate.definition.styleVariants![1].styleId = "graphite";
  expect(resourceFileSchema.safeParse(duplicate).success).toBe(false);
});
it("validates both prepared comic character files against the actual import schema", async () => {
  for (const filename of ["sunset-shimmer", "gwen"]) {
    const file = resourceFileSchema.parse(
      JSON.parse(
        await readFile(`exports/characters/${filename}.character.json`, "utf8"),
      ),
    );
    expect(file.kind).toBe("character");
    if (file.kind !== "character") throw Error("Expected character");
    expect(file.definition.styleVariants![0].styleId).toBe(
      "graphite-accent-comic",
    );
  }
});

it("does not replace an image shared by another style during a scoped import", () => {
  const file = fixture();
  file.definition.styleVariants![1].referenceAssetIds = ["pencil-ref"];
  file.images = file.images.filter((image) => image.id === "pencil-ref");
  const incoming = characterVariantFile(file, "pencil");
  incoming.images[0].dataUrl = "data:image/png;base64,CCCC";
  expect(() => mergeCharacterVariant(file, "pencil", incoming)).toThrow();
  expect(file.images[0].dataUrl).toBe("data:image/png;base64,AAAA");
});
