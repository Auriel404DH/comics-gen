import sharp from "sharp";
import {
  letteringSvg,
  pageLetteringSchema,
  textLayerLayout,
  visibleTextLayers,
  type PageLettering,
} from "../../shared/pageLettering";

export async function renderPageImage(
  source: string | Buffer,
  raw: PageLettering,
) {
  const page = pageLetteringSchema.parse(raw);
  const { data, info } = await sharp(source, { limitInputPixels: 40_000_000 })
    .autoOrient()
    .png()
    .toBuffer({ resolveWithObject: true });
  if (
    visibleTextLayers(page).some(
      (layer) => !textLayerLayout(layer, info.height / info.width).fits,
    )
  )
    throw Error(
      "Текст не помещается в облачке. Увеличьте область или уменьшите шрифт перед экспортом.",
    );
  if (!visibleTextLayers(page).length) return data;
  return sharp(data)
    .composite([
      {
        input: Buffer.from(letteringSvg(page, info.width, info.height)),
        top: 0,
        left: 0,
      },
    ])
    .png()
    .toBuffer();
}
