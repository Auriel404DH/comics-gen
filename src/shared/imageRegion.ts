import { z } from "zod";

export const regionSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().positive().max(1),
    height: z.number().positive().max(1),
  })
  .refine(
    (r) => r.x + r.width <= 1.00001 && r.y + r.height <= 1.00001,
    "Область за пределами изображения",
  );
