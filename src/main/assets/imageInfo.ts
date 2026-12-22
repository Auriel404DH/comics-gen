import { nativeImage } from "electron";
import sharp from "sharp";
export async function decodeImage(bytes: Buffer) {
  if (bytes.length > 100 * 1024 * 1024) throw Error("Файл превышает 100 МБ");
  const pipeline = sharp(bytes, {
    limitInputPixels: 40_000_000,
    failOn: "error",
  });
  const metadata = await pipeline.metadata();
  const ext = metadata.format === "jpeg" ? "jpg" : metadata.format;
  if (!["png", "jpg", "webp"].includes(ext ?? ""))
    throw Error("Поддерживаются только PNG, JPEG, WebP");
  const { data, info } = await pipeline
    .autoOrient()
    .png()
    .toBuffer({ resolveWithObject: true });
  const image = nativeImage.createFromBuffer(data);
  if (image.isEmpty()) throw Error("Не удалось прочитать изображение");
  return { ext: ext!, image, size: { width: info.width, height: info.height } };
}
