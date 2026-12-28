import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createLoopExportJob } from "./loopExportJob";

const options = { width: 4, height: 4, fps: 10 as const, duration: 0.4 };
function populated(target: string) {
  const job = createLoopExportJob(options, target);
  const frames = Array.from({ length: 4 }, (_, index) => {
    const bytes = Buffer.alloc(64);
    for (let pixel = 0; pixel < 16; pixel++) {
      bytes.set([30 + index * 40, 100, 170, pixel === 0 ? 0 : 255], pixel * 4);
    }
    job.append(index, bytes);
    return bytes;
  });
  return { job, frames };
}
it("encodes lossless RGBA frames with timing and infinite looping, deterministically", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-codec-"));
  try {
    const target = path.join(root, "loop.webp");
    const { job, frames } = populated(target);
    expect(await job.finish()).toMatchObject({ path: target });
    const bytes = await readFile(target);
    const metadata = await sharp(bytes, { animated: true }).metadata();
    expect(metadata).toMatchObject({
      width: 4,
      pageHeight: 4,
      pages: 4,
      loop: 0,
      hasAlpha: true,
      delay: [100, 100, 100, 100],
    });
    const decoded = await sharp(bytes, { animated: true })
      .ensureAlpha()
      .raw()
      .toBuffer();
    expect(decoded).toEqual(Buffer.concat(frames));
    await populated(target).job.finish();
    expect(await readFile(target)).toEqual(bytes);
    expect(await readdir(root)).toEqual(["loop.webp"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
it("rejects incomplete or reordered data; cancellation and codec errors preserve the existing result", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-failure-"));
  const target = path.join(root, "loop.webp");
  try {
    await writeFile(target, "previous result");
    const incomplete = createLoopExportJob(options, target);
    expect(() => incomplete.append(1, new Uint8Array(64))).toThrow();
    expect(() => incomplete.append(0, new Uint8Array(63))).toThrow();
    await expect(incomplete.finish()).rejects.toThrow("не полностью");
    const canceled = populated(target).job;
    const finishing = canceled.finish();
    canceled.cancel();
    expect(await finishing).toBeNull();
    const failure = vi
      .spyOn(sharp.prototype, "webp")
      .mockImplementationOnce(() => {
        throw Error("codec failure");
      });
    try {
      await expect(populated(target).job.finish()).rejects.toThrow(
        "codec failure",
      );
    } finally {
      failure.mockRestore();
    }
    expect(await readFile(target, "utf8")).toBe("previous result");
    expect(await readdir(root)).toEqual(["loop.webp"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
