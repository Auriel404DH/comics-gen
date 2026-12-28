import sharp from "sharp";
import { writeFile, rm } from "node:fs/promises";
import { renameSync } from "node:fs";
import { randomUUID } from "node:crypto";
import {
  planLoopExport,
  type LoopExportOptions,
} from "../../shared/loopExport";

export function createLoopExportJob(
  options: LoopExportOptions,
  target: string,
) {
  const plan = planLoopExport(options);
  const pixels = Buffer.alloc(plan.rawBytes);
  let received = 0,
    canceled = false,
    encoding = false;
  return {
    get encoding() {
      return encoding;
    },
    cancel() {
      canceled = true;
    },
    append(index: number, bytes: Uint8Array) {
      if (canceled || encoding)
        throw Error("Экспорт уже остановлен или кодируется");
      const length = plan.width * plan.height * 4;
      if (
        index !== received ||
        received >= plan.frames ||
        !(bytes instanceof Uint8Array) ||
        bytes.byteLength !== length
      )
        throw Error("Неверный порядок или размер кадра цикла");
      pixels.set(bytes, received * length);
      received++;
    },
    async finish() {
      if (canceled) return null;
      if (encoding || received !== plan.frames)
        throw Error("Цикл передан не полностью");
      encoding = true;
      const temporary = `${target}.${randomUUID()}.tmp`;
      try {
        const bytes = await sharp(pixels, {
          raw: {
            width: plan.width,
            height: plan.height * plan.frames,
            channels: 4,
            pageHeight: plan.height,
          },
        })
          .webp({
            lossless: true,
            exact: true,
            loop: 0,
            delay: Array(plan.frames).fill(plan.delay),
            effort: 3,
          })
          .timeout({ seconds: 120 })
          .toBuffer();
        if (canceled) return null;
        await writeFile(temporary, bytes, { flag: "wx" });
        if (canceled) return null;
        // Commit synchronously so cancellation cannot interleave with publication.
        renameSync(temporary, target);
        return { path: target, bytes: bytes.length };
      } finally {
        await rm(temporary, { force: true });
      }
    },
  };
}
