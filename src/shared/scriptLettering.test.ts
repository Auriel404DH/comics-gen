import { expect, it } from "vitest";
import { createProject, activeVersion } from "./model";
import { scriptSchema } from "./scriptSchema";
import { projectSchema } from "./projectSchema";
import {
  fitTextLayer,
  newTextLayer,
  textLayerLayout,
  visibleTextLayers,
} from "./pageLettering";
import { importScriptLettering, pageLetteringPrompt } from "./scriptLettering";
import {
  addImage,
  importScript,
  preparePrompt,
} from "../features/pages/pageWorkflow";

function fixture() {
  return importScript(
    createProject(),
    scriptSchema.parse({
      schemaVersion: 2,
      scenarioId: "lettering",
      story: {
        title: "Lettering",
        characters: [
          {
            id: "hero",
            name: "Hero",
            description: "A traveler",
            accentColor: "#efd48a",
          },
        ],
      },
      pages: [
        {
          id: "page-one",
          frames: [
            {
              id: "frame-one",
              action: "The traveler opens a door",
              texts: [
                {
                  id: "speech",
                  kind: "dialogue",
                  text: "overlay-only-words",
                  speakerId: "hero",
                },
                {
                  id: "caption",
                  kind: "caption",
                  text: "caption-original",
                  speakerId: "hero",
                },
                { id: "sound", kind: "sfx", text: "CLINK" },
              ],
              effects: [
                {
                  type: "sfx",
                  textId: "sound",
                  purpose: "Notice the door",
                  placement: "Near the handle",
                  appearance: "Small hand lettering",
                  intensity: "subtle",
                },
              ],
            },
          ],
        },
      ],
    }),
  );
}
it("imports script texts with identities and preserves manual edits on repeated import", () => {
  const project = fixture(),
    page = project.pages[0];
  page.letteringPlan = importScriptLettering(project, page);
  expect(page.letteringPlan.textLayers!.map((layer) => layer.kind)).toEqual([
    "speech",
    "caption",
    "plain",
  ]);
  const first = page.letteringPlan.textLayers![0];
  expect(first).toMatchObject({
    speakerId: "hero",
    sourceTextId: "speech",
    sourceFrameId: "frame-one",
  });
  first.text = "Edited locally";
  expect(importScriptLettering(project, page).textLayers).toEqual(
    page.letteringPlan.textLayers,
  );
  expect(projectSchema.parse(project).story.characters[0].accentColor).toBe(
    "#efd48a",
  );
});

it("generates a text-free prompt and attaches the captured lettering plan to the imported image", () => {
  const project = fixture(),
    page = project.pages[0];
  page.letteringPlan = importScriptLettering(project, page);
  const prompt = preparePrompt(project, page, false, "generate");
  expect(prompt.text).toContain("NO LETTERING");
  expect(prompt.text).not.toContain("overlay-only-words");
  expect(prompt.text).not.toContain("caption-original");
  expect(prompt.text).not.toContain('"textId": "sound"');
  expect(prompt.text.indexOf("FINAL LETTERING POLICY")).toBeGreaterThan(
    prompt.text.indexOf("PAGE ART DIRECTION"),
  );
  page.letteringPlan.textLayers![0].text = "A later change";
  addImage(
    project,
    page,
    {
      id: "image",
      path: "assets/image.png",
      mime: "image/png",
      width: 1000,
      height: 1600,
    },
    true,
  );
  expect(activeVersion(page)!.textLayers![0].text).toBe("overlay-only-words");
  expect(activeVersion(page)!.textMode).toBe("overlay");
  expect(project.script!.pages[0].frames[0].texts[0].text).toBe(
    "overlay-only-words",
  );
});

it("renders only explicitly embedded text in mixed mode and keeps it out of the editor overlay", () => {
  const project = fixture(),
    page = project.pages[0];
  page.letteringPlan = importScriptLettering(project, page);
  page.letteringPlan.textMode = "mixed";
  const caption = page.letteringPlan.textLayers![1];
  caption.rendering = "embedded";
  caption.text = "embedded-new-words";
  const prompt = preparePrompt(project, page, false, "generate");
  expect(prompt.text.split("embedded-new-words")).toHaveLength(2);
  expect(prompt.text).not.toContain("caption-original");
  expect(prompt.text).not.toContain("overlay-only-words");
  expect(
    visibleTextLayers(page.letteringPlan).map((layer) => layer.sourceTextId),
  ).toEqual(["speech", "sound"]);
  expect(
    pageLetteringPrompt(project, page).script!.frames[0].texts,
  ).toMatchObject([{ id: "caption", text: "embedded-new-words" }]);
});

it("fits multiline text without deleting characters and rejects duplicate script references", () => {
  const layer = {
    ...newTextLayer("fit"),
    text: "Длинная реплика\nна двух языках. Hello!",
    fontSize: 100,
  };
  const fitted = fitTextLayer(layer, 1.6);
  expect(fitted.text).toBe(layer.text);
  expect(textLayerLayout(fitted, 1.6).fits).toBe(true);
  const project = fixture(),
    page = project.pages[0];
  page.letteringPlan = importScriptLettering(project, page);
  page.letteringPlan.textLayers!.push({
    ...page.letteringPlan.textLayers![0],
    id: "duplicate",
  });
  expect(() => projectSchema.parse(project)).toThrow("дважды");
});
