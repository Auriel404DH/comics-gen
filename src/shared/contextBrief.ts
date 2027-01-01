import { z } from "zod";

export const contextBriefSchema = z.object({
  agreements: z.string().max(30000).default(""),
  wishes: z.string().max(16000).default(""),
  preserve: z.string().max(16000).default(""),
  avoid: z.string().max(16000).default(""),
  questions: z.string().max(16000).default(""),
});
