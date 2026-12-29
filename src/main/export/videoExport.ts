import { spawn } from "node:child_process";
import { mkdtemp, writeFile, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { pageHeight, scrollSteps } from "../../shared/videoPlan";
export const VIDEO_FPS = 30;
function runFfmpeg(args: string[], cwd: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(Error("Экспорт отменён"));
      return;
    }
    const process = spawn(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-nostdin", ...args],
      { cwd, windowsHide: true, stdio: ["ignore", "ignore", "pipe"] },
    );
    let errors = "";
    const abort = () => process.kill();
    signal.addEventListener("abort", abort, { once: true });
    process.stderr.on("data", (data) => {
      errors = (errors + data.toString()).slice(-4000);
    });
    process.once("error", (e) => {
      signal.removeEventListener("abort", abort);
      reject(
        Error(
          (e as NodeJS.ErrnoException).code === "ENOENT"
            ? "FFmpeg не найден. Установите FFmpeg и добавьте его в PATH, затем перезапустите приложение."
            : e.message,
        ),
      );
    });
    process.once("close", (code) => {
      signal.removeEventListener("abort", abort);
      if (signal.aborted) reject(Error("Экспорт отменён"));
      else if (code !== 0) reject(Error(`Ошибка FFmpeg: ${errors}`));
      else resolve();
    });
  });
}
async function buildWindow(
  folder: string,
  heights: number[],
  i: number,
  distance: number,
) {
  const layers: { input: string; top: number; left: number }[] = [];
  let height = 0;
  for (let j = i; j < heights.length && height < distance + 1920; j++) {
    layers.push({
      input: path.join(folder, `page-${j}.png`),
      top: height,
      left: 0,
    });
    height += heights[j];
  }
  await sharp({
    create: {
      width: 1080,
      height: Math.max(1920, height),
      channels: 3,
      background: "#000000",
    },
  })
    .composite(layers)
    .png()
    .toFile(path.join(folder, `window-${i}.png`));
}
export async function exportScrollVideo(
  files: string[],
  target: string,
  speed: number,
  signal: AbortSignal,
) {
  if (!files.length || !Number.isFinite(speed) || speed < 20 || speed > 1000)
    throw Error("Неверные параметры экспорта");
  const folder = await mkdtemp(path.join(tmpdir(), "comic-video-"));
  try {
    const heights: number[] = [];
    for (const [i, file] of files.entries()) {
      if (signal.aborted) throw Error("Экспорт отменён");
      const metadata = await sharp(file).metadata();
      const size = metadata.autoOrient;
      if (!size) throw Error("Не удалось определить размеры страницы");
      heights.push(pageHeight(size));
      await sharp(file)
        .autoOrient()
        .resize({ width: 1080 })
        .flatten({ background: "#000000" })
        .png()
        .toFile(path.join(folder, `page-${i}.png`));
    }
    const segments: string[] = [];
    const codec = [
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(VIDEO_FPS),
    ];
    const steps = scrollSteps(heights);
    const moving = steps
      .map((distance, index) => ({ distance, index }))
      .filter((step) => step.distance > 0);
    if (!moving.length) moving.push({ distance: 0, index: 0 });
    for (const [segmentIndex, { index: i, distance }] of moving.entries()) {
      if (signal.aborted) throw Error("Экспорт отменён");
      await buildWindow(folder, heights, i, distance);
      const last = segmentIndex === moving.length - 1;
      const args = [
        "-loop",
        "1",
        "-framerate",
        String(VIDEO_FPS),
        "-i",
        `window-${i}.png`,
        "-vf",
        `crop=1080:1920:0:'min(n*${speed}/${VIDEO_FPS},${distance})',setsar=1`,
      ];
      const frames =
        Math.ceil((distance / speed) * VIDEO_FPS) + (last ? VIDEO_FPS * 2 : 0);
      const filename = `segment-${i}.mp4`;
      await runFfmpeg(
        [...args, "-frames:v", String(frames), ...codec, filename],
        folder,
        signal,
      );
      segments.push(`file '${filename}'`);
    }
    await writeFile(
      path.join(folder, "segments.txt"),
      segments.join("\n"),
      "utf8",
    );
    await runFfmpeg(
      [
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        "segments.txt",
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        "complete.mp4",
      ],
      folder,
      signal,
    );
    if (signal.aborted) throw Error("Экспорт отменён");
    await copyFile(path.join(folder, "complete.mp4"), target);
    return target;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
