import { expect, it } from "vitest";
import { createProject, defaultStyle, makePage, makeFrame } from "./model";
import { styleSchema, scriptSchema } from "./scriptSchema";
import { projectSchema } from "./projectSchema";
import { exportScript } from "../features/script/exportScript";
import type { ArtisticProfile } from "./artisticProfileSchema";
import { z } from "zod";
import comicSchema from "../../docs/formats/comic.schema.json";

const profile: ArtisticProfile = {
  id: "test-profile",
  version: "1.0.0",
  specification: "A complete independent artistic specification.",
  visualCode: "Flat matte paper shapes, economical narrative panel.",
  rules: {
    shapeLanguage: "Organic",
    anatomy: "Simplified",
    face: "Expressive",
    eyes: "Minimal",
    hair: "Large shapes",
    contours: "Local",
    texture: "Paper",
    color: "Scene dependent",
    lighting: "Flat",
    environment: "Economical",
    composition: "Observational",
    detailEconomy: "Essential shapes only",
  },
  negativeRules: ["No gloss"],
  generationDefaults: {
    promptMode: "compact",
    detailLevel: "economical",
    referencePolicy: "style-only",
  },
  referenceRequirements: [
    {
      filename: "original.png",
      purpose: "style",
      preparation: "Use the original artwork only.",
    },
  ],
};
it("round-trips artistic data through project validation and scenario exchange", () => {
  const p = createProject();
  p.style = { ...defaultStyle(), profile };
  p.pages = [makePage("page", ["frame"])];
  p.frames.frame = makeFrame({
    id: "frame",
    action: "Wait",
    composition: "Side view",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  const saved = projectSchema.parse(JSON.parse(JSON.stringify(p)));
  expect(saved.style).toHaveProperty("profile", profile);
  const script = scriptSchema.parse(
    JSON.parse(JSON.stringify(exportScript(saved))),
  );
  expect(script.style).toHaveProperty("profile", profile);
});
it("keeps legacy styles unchanged and rejects malformed profile metadata", () => {
  const legacy = defaultStyle();
  expect(styleSchema.parse(legacy)).toEqual(legacy);
  expect(
    styleSchema.safeParse({
      ...legacy,
      profile: { ...profile, version: "", visualCode: "" },
    }).success,
  ).toBe(false);
});
it("accepts legacy and profiled scenario exports under the published JSON Schema", () => {
  const external = z.fromJSONSchema(JSON.parse(JSON.stringify(comicSchema)));
  const p = createProject();
  p.pages = [makePage("page", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "Wait",
    composition: "Side view",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  expect(external.safeParse(exportScript(p)).success).toBe(true);
  p.style = { ...p.style, profile };
  const doc = exportScript(p);
  expect(external.safeParse(doc).success).toBe(true);
  doc.style.profile!.version = "";
  expect(external.safeParse(doc).success).toBe(false);
});
