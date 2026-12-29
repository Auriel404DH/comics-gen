import { expect, it } from "vitest";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { exportScrollVideo } from "./videoExport";
import { scrollDuration } from "../../shared/videoPlan";
it(
  "exports an actual silent H264 MP4 with continuous downward movement",
  { timeout: 90000 },
  async () => {
    const root = await mkdtemp(path.join(tmpdir(), "comic-video-test-"));
    try {
      const files = [path.join(root, "red.png"), path.join(root, "blue.png")];
      await sharp({
        create: { width: 270, height: 405, channels: 3, background: "#d02020" },
      })
        .png()
        .toFile(files[0]);
      await sharp({
        create: { width: 270, height: 480, channels: 3, background: "#2020d0" },
      })
        .png()
        .toFile(files[1]);
      const output = path.join(root, "comic.mp4");
      await exportScrollVideo(
        files,
        output,
        1000,
        new AbortController().signal,
      );
      expect((await stat(output)).size).toBeGreaterThan(1000);
      const info = JSON.parse(
        execFileSync(
          "ffprobe",
          [
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            output,
          ],
          { windowsHide: true },
        ).toString(),
      );
      expect(info.streams).toHaveLength(1);
      expect(info.streams[0]).toMatchObject({
        codec_name: "h264",
        width: 1080,
        height: 1920,
        avg_frame_rate: "30/1",
      });
      expect(Number(info.format.duration)).toBeCloseTo(
        scrollDuration(
          [
            { width: 270, height: 405 },
            { width: 270, height: 480 },
          ],
          1000,
        ),
        0,
      );
      const pixel = (time: string) =>
        execFileSync(
          "ffmpeg",
          [
            "-v",
            "error",
            "-ss",
            time,
            "-i",
            output,
            "-frames:v",
            "1",
            "-vf",
            "scale=1:1",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "pipe:1",
          ],
          { windowsHide: true },
        );
      const first = pixel("0"),
        middle = pixel("0.66"),
        last = pixel("3");
      expect(first[0]).toBeGreaterThan(first[2] + 100);
      expect(Math.abs(middle[0] - middle[2])).toBeLessThan(30);
      expect(last[2]).toBeGreaterThan(last[0] + 100);
      const abort = new AbortController();
      abort.abort();
      await expect(
        exportScrollVideo(files, output, 1000, abort.signal),
      ).rejects.toThrow("отменён");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  },
);
