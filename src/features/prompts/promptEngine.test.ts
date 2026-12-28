import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { styleSchema } from "../../shared/scriptSchema";
import ink from "../../../resources/styles/ink-creatures/style.json";
import {
  buildPrompt,
  buildContextPackage,
  selectReferences,
} from "./buildPrompt";
import { resolvePromptReferences } from "./referenceSelection";
import { availableCorrections } from "./promptCorrections";

function fixture() {
  const p = createProject();
  p.style = styleSchema.parse({
    ...p.style,
    ...ink,
    profile: {
      ...ink.profile,
      specification: "FULL STYLE SPECIFICATION: distinctive faces and paper.",
    },
  });
  p.story.plot = "SECRET FULL PLOT: the club will disappear tomorrow.";
  p.story.setting = "GLOBAL WORLD SETTING";
  p.story.characters = [
    {
      id: "hero",
      name: "Mara",
      description: "Adult woman with red-and-yellow hair and a leather jacket.",
      assetIds: [],
    },
    {
      id: "other",
      name: "Unrelated",
      description: "UNRELATED CHARACTER",
      assetIds: [],
    },
  ];
  p.story.locations = [
    {
      id: "club",
      name: "Club",
      description: "Muted violet nightclub silhouettes.",
      assetIds: [],
    },
  ];
  p.pages = [makePage("page", ["before", "panel", "future"])];
  for (const id of p.pages[0].frameIds)
    p.frames[id] = makeFrame({
      id,
      action: "The red-haired woman lifts a glass.",
      composition: "Medium side view",
      characterIds: ["hero"],
      locationIds: ["club"],
      texts: [],
    });
  for (const id of ["before", "panel", "future"]) {
    p.assets[id] = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: 100,
      height: 100,
    };
    p.frames[id].variants = [
      {
        id: `v-${id}`,
        assetId: id,
        crop: { scale: 1, offsetX: 0, offsetY: 0 },
        lettering: [],
        review: "approved",
      },
    ];
    p.frames[id].activeVariantId = `v-${id}`;
  }
  return p;
}
it("keeps compact requests concrete without global plot or unrelated characters", () => {
  const p = fixture();
  const text = buildPrompt(
    p,
    "panel",
    "initial",
    "Keep her left hand visible.",
    [],
  );
  expect(text).toContain("dry-brush textures");
  expect(text).toContain("red-and-yellow hair");
  expect(text).toContain("lifts a glass");
  expect(text).toContain("Keep her left hand visible.");
  expect(text).not.toContain("SECRET FULL PLOT");
  expect(text).not.toContain("GLOBAL WORLD SETTING");
  expect(text).not.toContain("UNRELATED CHARACTER");
  expect(text).not.toContain("Mara:");
  expect(text).not.toContain("CHARACTERS\n\n");
});
it("separates chat context from the standalone context of one panel", () => {
  const p = fixture();
  const chat = buildContextPackage(p);
  expect(chat).toContain("SECRET FULL PLOT");
  expect(chat).toContain("UNRELATED CHARACTER");
  expect(chat).toContain("Wait for a separate");
  const full = buildPrompt(p, "panel", "initial", "", [], {
    detail: "full-context",
    includeNames: true,
  });
  expect(full).toContain("FULL STYLE SPECIFICATION");
  expect(full).toContain("Mara:");
  expect(full).not.toContain("UNRELATED CHARACTER");
  expect(full).not.toContain("SECRET FULL PLOT");
});
it("separates requested edits from preserved details in refine", () => {
  const p = fixture();
  const text = buildPrompt(
    p,
    "panel",
    "refine",
    "Remove the extra chair.",
    [],
    { preserve: "Keep the original facial identity." },
  );
  expect(text).toContain("Change:");
  expect(text).toContain("Remove the extra chair.");
  expect(text).toContain("Preserve:");
  expect(text).toContain("Keep the original facial identity.");
  expect(text).not.toContain("SECRET FULL PLOT");
});
it("never cuts a long action or personal note to meet a word target", () => {
  const p = fixture();
  p.frames.panel.action = "She carefully waits. ".repeat(150) + "ACTION END";
  const text = buildPrompt(p, "panel", "fresh", "PERSONAL NOTE END", [], {
    detail: "compact",
  });
  expect(text).toContain("ACTION END");
  expect(text).toContain("PERSONAL NOTE END");
  expect(text.split(/\s+/).length).toBeGreaterThan(150);
});
it("selects a nearby approved panel, never a future or rejected panel automatically", () => {
  const p = fixture();
  expect(selectReferences(p, "panel")).toEqual(["before"]);
  p.frames.before.variants[0].review = "rejected";
  expect(selectReferences(p, "panel")).toEqual([]);
  const manual = buildPrompt(p, "panel", "fresh", "", ["future"]);
  expect(manual).toContain("Reference 1");
});
it("respects explicit role priorities without duplicating attachments and keeps refine first", () => {
  const p = fixture();
  const config = {
    mode: "fresh" as const,
    notes: "",
    referenceIds: ["before", "future", "before"],
    references: [
      {
        assetId: "future",
        role: "composition" as const,
        priority: 200,
        instruction: "Angle only.",
      },
    ],
  };
  const refs = resolvePromptReferences(p, "panel", config);
  expect(refs.map((r) => r.assetId)).toEqual(["future", "before"]);
  expect(refs[0]).toMatchObject({
    role: "composition",
    instruction: "Angle only.",
  });
  expect(
    resolvePromptReferences(p, "panel", { ...config, mode: "refine" })[0],
  ).toMatchObject({ assetId: "panel", role: "previous-variant" });
  expect(availableCorrections(p.style).some((c) => c.id === "outlines")).toBe(
    false,
  );
});
