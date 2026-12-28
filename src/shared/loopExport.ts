import { z } from "zod";
const optionsSchema = z.object({
  width: z.number().int().min(1).max(4096),
  height: z.number().int().min(1).max(4096),
  fps: z.union([
    z.literal(10),
    z.literal(20),
    z.literal(25),
    z.literal(40),
    z.literal(50),
  ]),
  duration: z.number().finite().min(0.1).max(60),
});
export type LoopExportOptions = z.infer<typeof optionsSchema>;
export function planLoopExport(input: unknown) {
  const options = optionsSchema.parse(input);
  const frames = Math.max(2, Math.round(options.duration * options.fps));
  const rawBytes = options.width * options.height * 4 * frames;
  if (rawBytes > 128 * 1024 * 1024)
    throw Error(
      "Цикл превышает 128 МиБ растра. Уменьшите размер, FPS или длительность.",
    );
  return {
    ...options,
    frames,
    duration: frames / options.fps,
    delay: 1000 / options.fps,
    rawBytes,
  };
}
