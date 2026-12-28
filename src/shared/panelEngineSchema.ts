import { z } from "zod";
const unit = z.number().finite().min(0).max(1);
export const panelPathSchema = z
  .array(
    z.discriminatedUnion("op", [
      z.object({ op: z.literal("M"), x: unit, y: unit }),
      z.object({ op: z.literal("L"), x: unit, y: unit }),
      z.object({
        op: z.literal("C"),
        x1: unit,
        y1: unit,
        x2: unit,
        y2: unit,
        x: unit,
        y: unit,
      }),
      z.object({ op: z.literal("Z") }),
    ]),
  )
  .min(4)
  .max(16)
  .refine(
    (p) =>
      p[0].op === "M" &&
      p.at(-1)?.op === "Z" &&
      p.slice(1, -1).every((c) => c.op === "L" || c.op === "C"),
    "Нужен один замкнутый контур M…L/C…Z",
  );
export const borderSchema = z.object({
  preset: z.enum([
    "classic",
    "thin",
    "heavy",
    "rough-ink",
    "soft-graphic",
    "paper-cut",
    "borderless",
  ]),
  enabled: z.boolean(),
  opacity: unit,
  corner: z.enum(["miter", "round", "bevel"]),
  edge: z.enum(["solid", "ink", "soft", "paper"]),
  roughness: unit,
  seed: z.number().int().min(0).max(4294967295),
});
export const cropSchema = z.object({
  scale: z.number().finite().min(1).max(20),
  offsetX: z.number().finite(),
  offsetY: z.number().finite(),
});
export const cropBasisSchema = z.string().max(20000);
export const elementSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  assetId: z.string().regex(/^[A-Za-z0-9_-]+$/),
  rect: z.object({
    x: z.number().finite().min(-2).max(2),
    y: z.number().finite().min(-2).max(2),
    width: z.number().finite().positive().max(3),
    height: z.number().finite().positive().max(3),
  }),
  opacity: unit,
  clipToPanel: z.boolean(),
});
export type PanelPath = z.infer<typeof panelPathSchema>;
export type PanelBorder = z.infer<typeof borderSchema>;
export type PanelElement = z.infer<typeof elementSchema>;
