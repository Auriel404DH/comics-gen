import { nativeImage } from "electron";
export function decodeImage(bytes: Buffer) {
  if (bytes.length > 100 * 1024 * 1024) throw Error("Файл превышает 100 МБ");
  const ext = bytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ? "png"
    : bytes[0] === 255 && bytes[1] === 216
      ? "jpg"
      : bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP"
        ? "webp"
        : null;
  if (!ext) throw Error("Поддерживаются только PNG, JPEG, WebP");
  const image = nativeImage.createFromBuffer(bytes);
  if (image.isEmpty()) throw Error("Не удалось прочитать изображение");
  const size = image.getSize();
  if (size.width * size.height > 40_000_000)
    throw Error("Изображение превышает 40 мегапикселей");
  return { ext, image, size };
}
