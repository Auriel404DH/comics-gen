import { afterEach, expect, it, vi } from "vitest";
import {
  createProject,
  makeFrame,
  makePage,
  type Project,
} from "../../shared/model";
import { changeProject, flushProject, setProject } from "./projectStore";
import { updatePanel } from "../pages/panelLayout";

function fixture() {
  const p = createProject();
  p.pages = [makePage("page", ["f"])];
  p.story.characters = [
    { id: "hero", name: "Hero", description: "Red hair", assetIds: [] },
    { id: "other", name: "Other", description: "Blonde hair", assetIds: [] },
  ];
  p.story.locations = [
    { id: "club", name: "Club", description: "Dark", assetIds: [] },
  ];
  p.frames.f = makeFrame({
    id: "f",
    action: "Wait",
    composition: "Side view",
    characterIds: ["hero"],
    locationIds: ["club"],
    texts: [],
  });
  p.frames.f.prompt = {
    text: "My manual prompt",
    sourceRevision: 0,
    manuallyEdited: true,
  };
  return p;
}
async function save(update: (p: Project) => Project, p = fixture()) {
  const saved: Project[] = [];
  vi.stubGlobal("window", {
    comics: {
      saveProject: async (project: Project) => {
        saved.push(project);
      },
    },
  });
  setProject(p);
  expect(changeProject(update)).toBe(true);
  await flushProject();
  return saved.at(-1)!;
}
afterEach(() => {
  setProject(null);
  vi.unstubAllGlobals();
});

it.each([
  [
    "character appearance",
    (p: Project) => {
      p.story.characters[0].description = "Blue hair";
      return p;
    },
  ],
  [
    "location references",
    (p: Project) => {
      p.assets.ref = {
        id: "ref",
        path: "assets/ref.png",
        mime: "image/png",
        width: 100,
        height: 100,
      };
      p.story.locations[0].assetIds = ["ref"];
      return p;
    },
  ],
  [
    "style description",
    (p: Project) => {
      p.style.description = "Rough ink";
      return p;
    },
  ],
  [
    "panel geometry",
    (p: Project) => updatePanel(p, "page", "f", { width: 400 }),
  ],
] as const)(
  "keeps manual text but marks it stale after a change to %s",
  async (_name, update) => {
    const saved = await save(update);
    expect(saved.frames.f.prompt.sourceRevision).toBe(-1);
    expect(saved.frames.f.prompt.text).toBe("My manual prompt");
    expect(saved.frames.f.prompt.manuallyEdited).toBe(true);
  },
);
it("does not invalidate a prompt after an unrelated character or lettering-default change", async () => {
  const saved = await save((p) => {
    p.story.characters[1].description = "Black hair";
    p.style.letteringDefaults.dialogue.fontSize = 42;
    return p;
  });
  expect(saved.frames.f.prompt.sourceRevision).toBe(0);
});
it("keeps an explicit acknowledgement when reference settings and the draft are saved together", async () => {
  const p = fixture();
  p.frames.f.prompt.sourceRevision = -1;
  p.assets.ref = {
    id: "ref",
    path: "assets/ref.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  const saved = await save((q) => {
    q.frames.f.referenceIds = ["ref"];
    q.frames.f.prompt = {
      text: "Confirmed manual text",
      sourceRevision: q.revision,
      manuallyEdited: true,
      config: { mode: "fresh", notes: "", referenceIds: ["ref"] },
    };
    return q;
  }, p);
  expect(saved.frames.f.prompt.sourceRevision).toBe(0);
  expect(saved.frames.f.prompt.text).toBe("Confirmed manual text");
});
