import { expect, it } from "vitest";
import sharp from "sharp";
import { renderPageImage } from "./pageImage";
import {
  letteringSvg,
  newTextLayer,
  pageLetteringSchema,
  textKinds,
} from "../../shared/pageLettering";

it("renders Cyrillic, escapes XML and exports every balloon kind at source dimensions", async () => {
  const source = await sharp({
    create: { width: 800, height: 1200, channels: 3, background: "#427f68" },
  })
    .png()
    .toBuffer();
  const original = Buffer.from(source);
  for (const kind of Object.keys(textKinds) as (keyof typeof textKinds)[]) {
    const layer = { ...newTextLayer("test"), kind, text: "Привет & <мир>" };
    const page = { textMode: "overlay" as const, textLayers: [layer] };
    expect(letteringSvg(page, 800, 1200)).not.toContain("<мир>");
    const result = await renderPageImage(source, page);
    expect(await sharp(result).metadata()).toMatchObject({
      width: 800,
      height: 1200,
      format: "png",
    });
    expect(await sharp(result).raw().toBuffer()).not.toEqual(
      await sharp(source).ensureAlpha().raw().toBuffer(),
    );
  }
  expect(source).toEqual(original);
});

it("blocks clipping, but allows hidden layers and embedded-text pages", async () => {
  const source = await sharp({
    create: { width: 100, height: 200, channels: 4, background: "white" },
  })
    .png()
    .toBuffer();
  const layer = {
    ...newTextLayer("long"),
    text: "Очень длинная реплика ".repeat(30),
    fontSize: 100,
  };
  await expect(
    renderPageImage(source, { textMode: "overlay", textLayers: [layer] }),
  ).rejects.toThrow("не помещается");
  for (const page of [
    { textMode: "embedded" as const, textLayers: [layer] },
    { textMode: "mixed" as const, textLayers: [{ ...layer, hidden: true }] },
  ]) {
    expect(
      await sharp(await renderPageImage(source, page))
        .raw()
        .toBuffer(),
    ).toEqual(await sharp(source).raw().toBuffer());
  }
  expect(() =>
    pageLetteringSchema.parse({ textLayers: [layer, layer] }),
  ).toThrow();
  expect(() =>
    pageLetteringSchema.parse({
      textLayers: [
        { ...layer, region: { x: 0.9, y: 0, width: 0.4, height: 0.2 } },
      ],
    }),
  ).toThrow();
});
