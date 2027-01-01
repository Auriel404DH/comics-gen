import { expect, it } from "vitest";
import {
  activeVersion,
  createProject,
  type ScriptDocument,
} from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { scriptSchema } from "../../shared/scriptSchema";
import {
  addImage,
  appendPage,
  includedPages,
  movePage,
  importScript,
  pageReady,
  preparePrompt,
  selectVersion,
  scenarioPrompt,
  updateWorkingScript,
} from "./pageWorkflow";
function fixture() {
  const script = scriptSchema.parse({
    schemaVersion: 2,
    scenarioId: "story-1",
    story: {
      title: "Lanterns",
      plot: "An old man finds warmth.",
      characters: [
        { id: "old-man", name: "Old man", description: "Tall, bent posture" },
        { id: "girl", name: "Girl", description: "Small red scarf" },
      ],
      locations: [
        { id: "forest", name: "Forest", description: "Snow and sparse trees" },
      ],
    },
    pages: [
      {
        id: "page-1",
        frames: [
          {
            id: "panel-1",
            action: "The old man lifts a lantern",
            characterIds: ["old-man"],
            locationIds: ["forest"],
            texts: [],
          },
        ],
      },
      {
        id: "page-2",
        frames: [
          {
            id: "panel-2",
            action: "The girl arrives",
            characterIds: ["girl"],
            texts: [],
          },
        ],
      },
    ],
  });
  return importScript(createProject(), script);
}
const asset = (id: string, width = 900, height = 1600) => ({
  id,
  path: `assets/${id}.png`,
  mime: "image/png",
  width,
  height,
});
it("keeps independent script snapshots and rejects style/layout data", () => {
  const p = fixture(),
    other = importScript(createProject(), p.script!);
  other.script!.story.title = "Other";
  expect(p.script!.story.title).toBe("Lanterns");
  expect(p.id).not.toBe(other.id);
  expect(p.style.id).not.toBe(other.style.id);
  expect(() => scriptSchema.parse({ ...p.script, style: p.style })).toThrow();
  const bad = structuredClone(p.script!) as ScriptDocument;
  Object.assign(bad.pages[0].frames[0], { rect: { x: 0 } });
  expect(() => scriptSchema.parse(bad)).toThrow();
  expect(() => importScript(p, other.script!)).toThrow("закреплён");
});
it("keeps frame effects through import, save and generation without decorating quiet frames", () => {
  const p = fixture();
  const script = structuredClone(p.script!);
  const frame = script.pages[0].frames[0];
  frame.texts = [{ id: "sound-1", kind: "sfx", text: "CLINK" }];
  frame.effects = [
    {
      type: "reaction",
      purpose: "Recognition",
      placement: "Near the head",
      appearance: "Three uneven rays",
      intensity: "subtle",
    },
    {
      type: "motion",
      purpose: "Quick lift",
      placement: "Along the hand",
      appearance: "Two curved strokes",
      intensity: "moderate",
    },
    {
      type: "border",
      purpose: "Tension",
      placement: "Panel edge",
      appearance: "Uneven trembling contour",
      intensity: "strong",
    },
    {
      type: "sfx",
      purpose: "Glass contact",
      placement: "By the lantern",
      appearance: "Small tilted letters",
      intensity: "subtle",
      textId: "sound-1",
    },
  ];
  const imported = importScript(createProject(), script);
  const saved = projectSchema.parse(JSON.parse(JSON.stringify(imported)));
  expect(saved.script!.pages[0].frames[0].effects).toEqual(frame.effects);
  expect(saved.script!.pages[1].frames[0].effects).toEqual([]);
  const prompt = preparePrompt(saved, saved.pages[0], false, "generate").text;
  expect(prompt).toContain(JSON.stringify(saved.script!.pages[0], null, 2));
  expect(prompt).toContain("empty effects array means no added effects");
  expect(prompt).toContain("render that text once, exactly");
  const scenario = scenarioPrompt(createProject());
  expect(scenario).toContain('"effects"');
  expect(scenario).toContain(
    "Expressive panel borders may be described through effects",
  );
});

it("rejects malformed effects and sfx references outside the frame", () => {
  const script = fixture().script!;
  const frame = script.pages[0].frames[0];
  const effect = {
    type: "reaction",
    purpose: "Recognition",
    placement: "Near the head",
    appearance: "Three rays",
    intensity: "subtle",
  };
  for (const invalid of [
    { ...effect, type: "fire" },
    { ...effect, intensity: "maximum" },
    { ...effect, placement: " " },
    { ...effect, appearance: "" },
    { ...effect, extra: true },
    { ...effect, textId: "other" },
    { ...effect, type: "sfx" },
    { ...effect, type: "sfx", textId: "other" },
  ]) {
    expect(
      scriptSchema.safeParse({
        ...script,
        pages: [{ id: "page-1", frames: [{ ...frame, effects: [invalid] }] }],
      }).success,
    ).toBe(false);
  }
  frame.texts = [{ id: "dialogue-1", kind: "dialogue", text: "Hello" }];
  expect(
    scriptSchema.safeParse({
      ...script,
      pages: [
        {
          id: "page-1",
          frames: [
            {
              ...frame,
              effects: [{ ...effect, type: "sfx", textId: "dialogue-1" }],
            },
          ],
        },
      ],
    }).success,
  ).toBe(false);
});
it("allows generation without model sheets and includes participating approved references", () => {
  const p = fixture(),
    page = p.pages[0];
  expect(pageReady(p, page.id)).toBe(true);
  expect(preparePrompt(p, page, false, "generate").assetIds).toEqual([]);
  for (const id of ["old-man", "girl", "forest"]) {
    addImage(p, p.references[id], asset(`${id}-ref`), false);
    activeVersion(p.references[id])!.approved = true;
  }
  const prompt = preparePrompt(p, page, false, "generate");
  expect(prompt.assetIds).toEqual(["old-man-ref", "forest-ref"]);
  expect(prompt.text).toContain("9:16");
  expect(prompt.text).not.toContain("girl-ref");
  expect(prompt.text).toContain(p.globalInstructions);
  expect(prompt.text).toContain("never invent dialogue");
});
it("uses a real model sheet prompt and preserves stylized geometry", () => {
  const p = fixture();
  const prompt = preparePrompt(p, p.references["old-man"], true, "generate");
  expect(prompt.text).toContain("CHARACTER MODEL SHEET");
  expect(prompt.text).toContain("front, side, back and three-quarter");
  expect(prompt.text).toContain("intentional simplifications");
  expect(prompt.text).not.toContain(p.story.plot);
});
it("accepts original page proportions without cropping", () => {
  const p = fixture();
  addImage(p, p.pages[0], asset("page-2-3", 1024, 1536), true);
  expect(p.assets[activeVersion(p.pages[0])!.assetId]).toMatchObject({
    width: 1024,
    height: 1536,
  });
  expect(projectSchema.parse(p).pages[0].versions).toHaveLength(1);
});

it("keeps original versions, prompts and approvals through edits and rollback", () => {
  const p = fixture(),
    visual = p.references["old-man"];
  const first = preparePrompt(p, visual, true, "generate");
  addImage(p, visual, asset("first"), false);
  const original = activeVersion(visual)!;
  original.approved = true;
  const edit = preparePrompt(p, visual, true, "edit", "Fix the hand", {
    x: 0.2,
    y: 0.3,
    width: 0.3,
    height: 0.2,
  });
  expect(edit.assetIds).toContain("first");
  expect(edit.sourceVersionId).toBe(original.id);
  expect(edit.text).toContain("Return the entire corrected image");
  addImage(p, visual, asset("corrected"), false);
  expect(activeVersion(visual)!.approved).toBe(false);
  expect(activeVersion(visual)!.promptId).toBe(edit.id);
  expect(original.promptId).toBe(first.id);
  selectVersion(visual, original.id);
  expect(activeVersion(visual)!.approved).toBe(true);
  expect(visual.versions).toHaveLength(2);
  expect(projectSchema.parse(JSON.parse(JSON.stringify(p)))).toEqual(p);
});
it("rejects unknown characters, duplicate IDs and invalid edit regions", () => {
  const p = fixture(),
    script = structuredClone(p.script!);
  script.pages[0].frames[0].characterIds = ["missing"];
  expect(() => scriptSchema.parse(script)).toThrow("Неизвестный персонаж");
  script.pages[0].frames[0].characterIds = [];
  script.pages[1].id = script.pages[0].id;
  expect(() => scriptSchema.parse(script)).toThrow("Повторяющийся");
  const v = p.references["old-man"];
  addImage(p, v, asset("ref"), false);
  expect(() =>
    preparePrompt(p, v, true, "edit", "Fix", {
      x: 0.9,
      y: 0,
      width: 0.4,
      height: 0.1,
    }),
  ).toThrow();
});

it("continues from the selected approved image and its version-specific final state", () => {
  const p = fixture();
  addImage(p, p.references.girl, asset("girl-sheet"), false);
  activeVersion(p.references.girl)!.approved = true;
  expect(() => preparePrompt(p, p.pages[1], false, "generate")).toThrow(
    "предыдущую страницу",
  );
  addImage(p, p.pages[0], asset("previous-page"), true);
  const first = activeVersion(p.pages[0])!;
  first.approved = true;
  first.finalState = "Lantern rests on the counter; both hands are empty.";
  const prompt = preparePrompt(p, p.pages[1], false, "generate");
  expect(prompt.assetIds).toContain("previous-page");
  expect(prompt.text).toContain(first.finalState);
  expect(prompt.text).not.toContain("PREVIOUS PAGE EVENTS");
  addImage(p, p.pages[0], asset("replacement"), true);
  expect(activeVersion(p.pages[0])!.finalState).toBe("");
  expect(preparePrompt(p, p.pages[1], false, "generate").assetIds).toContain(
    "previous-page",
  );
  selectVersion(p.pages[0], first.id);
  expect(preparePrompt(p, p.pages[1], false, "generate").assetIds).toContain(
    "previous-page",
  );
  expect(projectSchema.parse(JSON.parse(JSON.stringify(p)))).toEqual(p);
});

it("updates narrative beats and exact sfx without losing images or prompt history", () => {
  const p = fixture();
  addImage(p, p.pages[0], asset("page"), true);
  activeVersion(p.pages[0])!.approved = true;
  const script = structuredClone(p.script!);
  script.pages[0].frames[0].texts.push({
    id: "sound",
    kind: "sfx",
    text: "CLINK",
  });
  script.pages[1].frames.push({
    ...structuredClone(script.pages[1].frames[0]),
    id: "reaction",
    action: "Her hand stops halfway to the lantern",
    emotion: "Hesitation",
  });
  const updated = updateWorkingScript(p, script);
  expect(updated.script!.pages[0].frames[0].texts[0].text).toBe("CLINK");
  expect(updated.pages[0].versions).toHaveLength(1);
  expect(activeVersion(updated.pages[0])!.approved).toBe(false);
  expect(updated.script!.pages[1].frames).toHaveLength(2);
  const invalid = structuredClone(script);
  invalid.pages.shift();
  expect(() => updateWorkingScript(updated, invalid)).toThrow("историей");
  expect(() =>
    updateWorkingScript(updated, { ...script, scenarioId: "other" }),
  ).toThrow("scenarioId");
});

it("applies page direction after conflicting legacy style rules but keeps model sheets separate", () => {
  const p = fixture();
  p.style.description = "No balloons, no lettering, no borders.";
  addImage(p, p.references["old-man"], asset("sheet"), false);
  activeVersion(p.references["old-man"])!.approved = true;
  const prompt = preparePrompt(p, p.pages[0], false, "generate");
  expect(prompt.text.indexOf("PAGE ART DIRECTION v3")).toBeGreaterThan(
    prompt.text.indexOf(p.style.description),
  );
  expect(prompt.text).toContain(
    "Do not assign characters permanent screen sides",
  );
  expect(prompt.text).toContain("Smiling is not the default");
  expect(
    preparePrompt(p, p.references["old-man"], true, "generate").text,
  ).not.toContain("PAGE ART DIRECTION v3");
  const scenario = scenarioPrompt(createProject());
  expect(scenario).toContain("kind sfx");
  expect(scenario).toContain("not a fixed panel count");
  expect(scenario).toContain("fully text-free");
});

it("imports, reorders, excludes and restores standalone pages without losing versions", () => {
  const p = createProject();
  p.setup = "ready";
  const first = appendPage(p),
    second = appendPage(p);
  addImage(p, first, asset("first", 1024, 1536), true);
  addImage(p, second, asset("second", 600, 2200), true);
  activeVersion(first)!.approved = true;
  movePage(p, second.id, -1);
  expect(includedPages(p).map((page) => page.id)).toEqual([
    second.id,
    first.id,
  ]);
  second.excluded = true;
  expect(includedPages(p)).toEqual([first]);
  expect(projectSchema.parse(JSON.parse(JSON.stringify(p))).pages).toHaveLength(
    2,
  );
  second.excluded = false;
  expect(activeVersion(first)!.approved).toBe(true);
  expect(activeVersion(second)!.assetId).toBe("second");
});
it("attaches a later script by page order preserving images and approvals", () => {
  const p = createProject();
  p.setup = "ready";
  const first = appendPage(p),
    second = appendPage(p);
  addImage(p, first, asset("first"), true);
  activeVersion(first)!.approved = true;
  const imported = importScript(p, fixture().script!);
  expect(imported.script!.pages.map((page) => page.id)).toEqual([
    first.id,
    second.id,
  ]);
  expect(activeVersion(imported.pages[0])!.approved).toBe(true);
  expect(activeVersion(imported.pages[0])!.assetId).toBe("first");
  const third = appendPage(imported);
  addImage(imported, third, asset("third"), true);
  movePage(imported, third.id, -1);
  const ids = imported.pages.map((page) => page.id);
  expect(
    updateWorkingScript(imported, imported.script!).pages.map(
      (page) => page.id,
    ),
  ).toEqual(ids);
});
it("edits an entire standalone page using explicit reference roles and tracks ancestry", () => {
  const p = createProject();
  const page = appendPage(p),
    other = appendPage(p);
  addImage(p, page, asset("original"), true);
  addImage(p, other, asset("face-ref"), true);
  const original = activeVersion(page)!;
  const prompt = preparePrompt(
    p,
    page,
    false,
    "edit",
    "Change the gaze only",
    undefined,
    [{ assetId: "face-ref", role: "Face geometry only" }],
  );
  expect(prompt.text).toContain("Face geometry only");
  expect(prompt.assetIds).toContain("original");
  expect(prompt.assetIds).toContain("face-ref");
  addImage(p, page, asset("edited"), true);
  expect(activeVersion(page)!.sourceVersionId).toBe(original.id);
  expect(projectSchema.parse(p).pages[0].versions).toHaveLength(2);
  expect(preparePrompt(p, page, false, "regenerate").text).toContain(
    "actual events",
  );
});

it("documents existing pages without inventing dialogue or rebalancing page breaks", () => {
  const p = createProject();
  const page = appendPage(p);
  addImage(p, page, asset("drawn"), true);
  const prompt = scenarioPrompt(p);
  expect(prompt).toContain(page.id);
  expect(prompt).toContain("do not rebalance page breaks");
  expect(prompt).not.toContain("Propose context-appropriate");
});

it("keeps exported script order aligned with reordered pages", () => {
  const p = fixture();
  movePage(p, "page-2", -1);
  expect(p.script!.pages.map((page) => page.id)).toEqual(["page-2", "page-1"]);
  expect(projectSchema.parse(p).pages.map((page) => page.id)).toEqual([
    "page-2",
    "page-1",
  ]);
});
it("keeps local edits free of instructions to redesign the page", () => {
  const p = fixture();
  addImage(p, p.pages[0], asset("original"), true);
  const prompt = preparePrompt(
    p,
    p.pages[0],
    false,
    "edit",
    "Change only the eyebrow",
  );
  expect(prompt.text).toContain("LOCAL EDIT: preserve the existing layout");
  expect(prompt.text).not.toContain("PAGE ART DIRECTION v3");
});

it("attaches only active style examples and includes their scoped instructions", () => {
  const p = fixture();
  addImage(p, p.pages[0], asset("style-active"), true);
  addImage(p, p.pages[0], asset("style-archived"), true);
  p.style.exampleAssetIds = ["style-archived", "style-active"];
  p.style.referenceNotes = {
    "style-active": {
      role: "faces",
      take: "Keep the uneven pencil line",
      ignore: "Do not copy the dress",
      status: "primary",
    },
    "style-archived": {
      role: "color",
      take: "Old polished shading",
      ignore: "",
      status: "archived",
    },
  };
  const prompt = preparePrompt(p, p.references["old-man"], true, "generate");
  expect(prompt.assetIds).toContain("style-active");
  expect(prompt.assetIds).not.toContain("style-archived");
  expect(prompt.text).toContain("Keep the uneven pencil line");
  expect(prompt.text).not.toContain("Old polished shading");
});

it("switches character variants with the project style without leaking the previous model", () => {
  const p = fixture();
  addImage(p, p.references["old-man"], asset("first-model"), false);
  activeVersion(p.references["old-man"])!.approved = true;
  p.assets["second-model"] = asset("second-model");
  p.characterDesigns = {
    "old-man": {
      id: "old-man",
      name: "Old man",
      description: "Common identity",
      continuityRules: [],
      negativeRules: [],
      referenceAssetIds: [],
      styleVariants: [
        {
          id: "one",
          styleId: p.style.id,
          styleName: "First",
          description: "First geometry",
          continuityRules: [],
          negativeRules: [],
          referenceAssetIds: ["first-model"],
        },
        {
          id: "two",
          styleId: "second-style",
          styleName: "Second",
          description: "Second geometry",
          continuityRules: [],
          negativeRules: [],
          referenceAssetIds: ["second-model"],
        },
      ],
    },
  };
  p.style.id = "second-style";
  const prompt = preparePrompt(p, p.pages[0], false, "generate");
  expect(prompt.assetIds).toContain("second-model");
  expect(prompt.assetIds).not.toContain("first-model");
  expect(prompt.text).toContain("Second geometry");
  expect(prompt.text).not.toContain("First geometry");
});
