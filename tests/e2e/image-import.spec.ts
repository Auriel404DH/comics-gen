import { enterWorkbench } from "./workbench";
import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("image import rejects invalid content and honors JPEG EXIF rotation", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-image-"));
  const app = await electron.launch({
    args: ["."],
    env: { ...process.env, COMIC_TEST_ROOT: root },
  });
  try {
    const page = await app.firstWindow();
    await page
      .getByRole("button", { name: "＋ Создать комикс", exact: true })
      .click();
    await enterWorkbench(page);
    await expect(
      page.getByRole("heading", { name: "Сценарий", exact: true }),
    ).toBeVisible();
    const bad = await page.evaluate(() =>
      window.comics
        .importImage({ name: "fake.png", bytes: new Uint8Array([1, 2, 3]) })
        .then(
          () => false,
          () => true,
        ),
    );
    expect(bad).toBe(true);
    const jpeg = await app.evaluate(({ nativeImage }) => {
      const base = nativeImage
        .createFromBitmap(Buffer.alloc(2 * 3 * 4, 255), { width: 2, height: 3 })
        .toJPEG(90);
      const exif = Buffer.from(
        "ffe1002245786966000049492a0008000000010012010300010000000600000000000000",
        "hex",
      );
      return [...Buffer.concat([base.subarray(0, 2), exif, base.subarray(2)])];
    });
    const asset = await page.evaluate(
      (bytes) =>
        window.comics.importImage({
          name: "rotated.jpg",
          bytes: new Uint8Array(bytes),
        }),
      jpeg,
    );
    expect(asset).toMatchObject({ width: 3, height: 2, mime: "image/jpeg" });
    const webp = await page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 7;
      c.height = 5;
      c.getContext("2d")!.fillRect(0, 0, 7, 5);
      const b = await new Promise<Blob>((resolve) =>
        c.toBlob((blob) => resolve(blob!), "image/webp"),
      );
      const bytes = new Uint8Array(await b.arrayBuffer());
      const asset = await window.comics.importImage({
        name: "sample.webp",
        bytes,
      });
      const original = await window.comics.readAsset(asset!, true);
      return {
        width: asset?.width,
        height: asset?.height,
        mime: asset?.mime,
        original: original.startsWith("data:image/webp;base64,"),
      };
    });
    expect(webp).toEqual({
      width: 7,
      height: 5,
      mime: "image/webp",
      original: true,
    });
  } finally {
    await app.close();
    await rm(root, { recursive: true, force: true });
  }
});
