import { expect, it } from "vitest";
import { createProject } from "./model";
import { migrateProject } from "./migrateProject";
import { preparePrompt } from "../features/pages/pageWorkflow";
import { emptyVisual } from "./model";
it("keeps creative agreements while dropping obsolete chat preparation state", () => {
  const project = {
    ...createProject(),
    chat: {
      brief: { agreements: "Keep the glass" },
      draft: { request: "old task" },
    },
  };
  const migrated = migrateProject(project);
  expect(migrated.contextBrief?.agreements).toBe("Keep the glass");
  expect(migrated).not.toHaveProperty("chat");
  expect(project.chat.brief.agreements).toBe("Keep the glass");
});
it("asks for composition choices before generation without imposing that step on edits", () => {
  const project = createProject();
  project.pages = [{ ...emptyVisual("one"), brief: "A quiet pause" }];
  const prompt = preparePrompt(project, project.pages[0], false, "generate");
  expect(prompt.text).toContain("ENTIRE active library");
  expect(prompt.text).toContain("Wait for the user's selection");
  expect(prompt.text).toContain(
    "Do not generate the page in the initial response",
  );
});

it("uses the last approved predecessor consistently in page requests", () => {
  const project = createProject();
  for (const id of ["approved-art", "draft-art"])
    project.assets[id] = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: 10,
      height: 20,
    };
  project.pages = [
    {
      ...emptyVisual("one"),
      activeVersionId: "draft",
      versions: [
        {
          id: "approved",
          assetId: "approved-art",
          approved: true,
          createdAt: "one",
          finalState: "A glass",
        },
        {
          id: "draft",
          assetId: "draft-art",
          approved: false,
          createdAt: "two",
          finalState: "No glass",
        },
      ],
    },
    { ...emptyVisual("two"), brief: "A pause" },
  ];
  const prompt = preparePrompt(project, project.pages[1], false, "generate");
  expect(prompt.assetIds).toContain("approved-art");
  expect(prompt.assetIds).not.toContain("draft-art");
  expect(prompt.continuity?.source?.versionId).toBe("approved");
});
