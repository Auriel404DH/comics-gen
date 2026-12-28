import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { exportScript } from "./exportScript";
import { parseScript, createFromScript } from "./parseScript";
import { previewImport, applyImport } from "./mergeScript";
import { updateFrameScript } from "./storyCommands";
import { buildPrompt, buildScenarioPrompt } from "../prompts/buildPrompt";
import publicSchema from "../../../docs/formats/comic.schema.json";
import { z } from "zod";

const external = z.fromJSONSchema(JSON.parse(JSON.stringify(publicSchema)));

const visual = {
  narrativeImportance: "high",
  emotionalIntensity: "low",
  pacing: "slow",
  shotType: "close side view",
  cameraAngle: "slightly above the hand",
  preferredAspectRatio: 1.5,
  panelRole: "detail",
  insetSuitability: true,
  overlapSuitability: false,
} as const;

function fixture() {
  const p = createProject();
  p.pages = [makePage("page", ["frame"])];
  p.frames.frame = makeFrame({
    id: "frame",
    action: "A woman adjusts a lantern handle.",
    composition: "Only her hand, coat and lantern visible.",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  return p;
}

it("keeps optional visual characteristics through parsing, creation, saving and export without changing legacy documents", () => {
  const p = fixture();
  const legacy = exportScript(p);
  expect(parseScript(JSON.stringify(legacy))).toEqual({
    ok: true,
    document: legacy,
  });
  const raw = structuredClone(legacy);
  raw.baseExchangeRevision = null;
  Object.assign(raw.pages[0].frames[0], visual);
  expect(external.safeParse(raw).success).toBe(true);
  const parsed = parseScript(JSON.stringify(raw));
  expect(parsed.ok).toBe(true);
  if (!parsed.ok) throw Error("Invalid fixture");
  expect(parsed.document.pages[0].frames[0]).toMatchObject(visual);
  const draft = createProject();
  const created = createFromScript(draft, parsed.document);
  const saved = projectSchema.parse(JSON.parse(JSON.stringify(created)));
  expect(exportScript(saved).pages[0].frames[0]).toMatchObject(visual);
  const fields = publicSchema.properties.pages.items.properties.frames.items;
  for (const key of Object.keys(visual)) {
    expect(fields.properties).toHaveProperty(key);
    expect(fields.required).not.toContain(key);
  }
});

it("validates invalid visual values while allowing every field to be absent", () => {
  for (const bad of [
    { narrativeImportance: "urgent" },
    { emotionalIntensity: 7 },
    { pacing: "turbo" },
    { panelRole: "poster" },
    { preferredAspectRatio: 0 },
    { preferredAspectRatio: -1 },
    { insetSuitability: "yes" },
    { overlapSuitability: 1 },
  ]) {
    const raw = exportScript(fixture());
    Object.assign(raw.pages[0].frames[0], bad);
    expect(parseScript(JSON.stringify(raw)).ok).toBe(false);
    expect(external.safeParse(raw).success).toBe(false);
  }
});

it("keeps locally added hints when a legacy reply omits them and allows an explicit returned removal from the exported base", () => {
  const p = fixture();
  p.exchange.lastExported = exportScript(p);
  p.frames.frame.panelRole = "reaction";
  const legacy = structuredClone(p.exchange.lastExported);
  legacy.pages[0].frames[0].action = "The lantern goes out.";
  const kept = applyImport(p, previewImport(p, legacy), {});
  expect(kept.frames.frame.panelRole).toBe("reaction");
  expect(kept.frames.frame.action).toBe("The lantern goes out.");
  kept.exchange.lastExported = exportScript(kept);
  const cleared = structuredClone(kept.exchange.lastExported);
  delete cleared.pages[0].frames[0].panelRole;
  expect(
    applyImport(kept, previewImport(kept, cleared), {}).frames.frame.panelRole,
  ).toBeUndefined();
});

it("merges visual fields independently and protects local edits and existing artwork", () => {
  const p = fixture();
  Object.assign(p.frames.frame, visual);
  p.exchange.lastExported = exportScript(p);
  p.frames.frame.shotType = "local close-up";
  p.frames.frame.prompt = {
    text: "HAND EDIT",
    sourceRevision: 0,
    manuallyEdited: true,
  };
  p.assets.art = {
    id: "art",
    path: "assets/art.png",
    mime: "image/png",
    width: 20,
    height: 20,
  };
  p.frames.frame.variants = [
    {
      id: "v",
      assetId: "art",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  p.frames.frame.activeVariantId = "v";
  const incoming = structuredClone(p.exchange.lastExported);
  incoming.pages[0].frames[0].shotType = "incoming wide view";
  incoming.pages[0].frames[0].panelRole = "reaction";
  const preview = previewImport(p, incoming);
  expect(preview.conflicts.map((c) => c.key)).toContain("frame.shotType");
  const local = applyImport(p, preview, {});
  expect(local.frames.frame).toMatchObject({
    shotType: "local close-up",
    panelRole: "reaction",
    activeVariantId: "v",
  });
  expect(local.frames.frame.variants).toEqual(p.frames.frame.variants);
  expect(local.frames.frame.prompt).toMatchObject({
    text: "HAND EDIT",
    sourceRevision: -1,
    manuallyEdited: true,
  });
  expect(
    applyImport(p, preview, { "frame.shotType": "incoming" }).frames.frame
      .shotType,
  ).toBe("incoming wide view");
});

it("passes explicit shot and angle to panel generation without replacing actual panel geometry", () => {
  const p = fixture();
  const changed = updateFrameScript(p, "frame", visual);
  const prompt = buildPrompt(changed, "frame", "initial", "", []);
  expect(prompt).toContain(visual.shotType);
  expect(prompt).toContain(visual.cameraAngle);
  expect(prompt).toContain(p.frames.frame.action);
  expect(prompt).toContain(p.frames.frame.composition);
  expect(prompt).toContain("1016 × 1856");
  expect(changed.frames.frame.prompt.sourceRevision).toBe(-1);
  expect(p.frames.frame).not.toHaveProperty("shotType");
});

it("requests visual comic storytelling with separate physical action and observation, preserving exchange identity", () => {
  const p = fixture();
  p.exchange.revision = 3;
  p.exchange.scenarioId = "scenario-stable";
  p.exchange.lastExported = exportScript(p);
  const prompt = buildScenarioPrompt(p);
  expect(prompt).toContain("comic, not a film storyboard");
  expect(prompt).toContain("physical action");
  expect(prompt).toContain("visual ellipsis");
  expect(prompt).toContain("panelRole");
  expect(prompt).toContain("baseExchangeRevision 3");
  expect(prompt).toContain("scenario-stable");
  expect(prompt).toContain('"id":"frame"');
  expect(prompt).not.toContain("baseExchangeRevision null for initial import");
  p.exchange.lastAccepted = {
    ...exportScript(p),
    scenarioId: "legacy-bound-scenario",
  };
  delete p.exchange.scenarioId;
  expect(buildScenarioPrompt(p)).toContain("scenarioId legacy-bound-scenario");
});
