import { z } from "zod";
export const loopSchema = z.object({
  enabled: z.boolean(),
  duration: z.number().finite().positive(),
  effects: z
    .array(
      z.object({
        id: z.string().regex(/^[A-Za-z0-9_-]+$/),
        enabled: z.boolean(),
        kind: z.enum([
          "dust",
          "rain",
          "snow",
          "smoke",
          "light",
          "sway",
          "breathe",
        ]),
        intensity: z.number().finite().min(0).max(1),
        cycles: z.number().int().min(1).max(12),
        phase: z.number().finite().min(0).max(1),
        seed: z.number().int().min(0).max(4294967295),
        region: z
          .object({
            x: z.number().min(0).max(1),
            y: z.number().min(0).max(1),
            width: z.number().positive().max(1),
            height: z.number().positive().max(1),
          })
          .refine((r) => r.x + r.width <= 1.00001 && r.y + r.height <= 1.00001),
        elementId: z.string().optional(),
        variantId: z.string().optional(),
      }),
    )
    .max(16),
});
export type FrameLoop = z.infer<typeof loopSchema>;
export type LoopEffect = FrameLoop["effects"][number];
