import { it, expect } from "vitest";
import { createProject, makeFrame } from "../../shared/model";
import { updateStory, updateFrameScript } from "./storyCommands";
it("preserves frame identity and manual prompt when story context changes", () => {
  const p = createProject();
  p.frames.f = makeFrame({
    id: "f",
    action: "Old",
    composition: "Wide",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p.frames.f.prompt = {
    text: "My prompt",
    sourceRevision: 0,
    manuallyEdited: true,
  };
  const next = updateFrameScript(updateStory(p, { setting: "Mars" }), "f", {
    action: "New",
  });
  expect(next.frames.f.id).toBe("f");
  expect(next.frames.f.prompt.text).toBe("My prompt");
  expect(next.story.setting).toBe("Mars");
  expect(p.frames.f.action).toBe("Old");
});
