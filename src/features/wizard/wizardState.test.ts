import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { resumeWizardStep, nextWizardFrame } from "./wizardState";
it("resumes safely without inventing completion or requiring linear navigation", () => {
  const project = createProject();
  expect(resumeWizardStep(project)).toBe("idea");
  expect(resumeWizardStep(project, "styles")).toBe("styles");
  expect(resumeWizardStep(project, "invalid")).toBe("idea");
  project.pages = [makePage("page", ["f"])];
  project.frames.f = makeFrame({
    id: "f",
    action: "Wait",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  expect(resumeWizardStep(project)).toBe("images");
  project.frames.f.variants = [
    {
      id: "v",
      assetId: "art",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  project.frames.f.activeVariantId = "v";
  expect(resumeWizardStep(project)).toBe("images");
  project.frames.f.variants[0].review = "approved";
  expect(resumeWizardStep(project)).toBe("finish");
  expect(resumeWizardStep(project, "pages")).toBe("pages");
  project.frames.second = {
    ...project.frames.f,
    id: "second",
    activeVariantId: undefined,
    variants: [],
  };
  project.pages[0].frameIds.push("second");
  expect(nextWizardFrame(project, "f")).toBe("second");
  expect(nextWizardFrame(project, "second")).toBeUndefined();
});
