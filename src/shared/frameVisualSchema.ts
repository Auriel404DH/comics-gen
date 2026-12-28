import { z } from "zod";

const intensity = z.enum(["low", "medium", "high"]);
export const frameVisualSchema = z.object({
  narrativeImportance: intensity.optional(),
  emotionalIntensity: intensity.optional(),
  pacing: z.enum(["slow", "steady", "fast"]).optional(),
  shotType: z.string().trim().min(1).optional(),
  cameraAngle: z.string().trim().min(1).optional(),
  preferredAspectRatio: z.number().finite().positive().optional(),
  panelRole: z
    .enum([
      "establishing",
      "action",
      "reaction",
      "detail",
      "dialogue",
      "transition",
      "reveal",
      "atmospheric",
      "parallel-action",
    ])
    .optional(),
  insetSuitability: z.boolean().optional(),
  overlapSuitability: z.boolean().optional(),
});
export type FrameVisual = z.infer<typeof frameVisualSchema>;
export const frameVisualKeys = frameVisualSchema.keyof().options;
