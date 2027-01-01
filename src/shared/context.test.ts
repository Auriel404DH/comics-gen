import { describe, expect, it } from "vitest";
import { createProject, emptyVisual } from "./model";
import { solutionSchema } from "./resourceSchema";
import { buildProjectContext } from "./buildProjectContext";
import { projectContextSchema } from "./contextSchema";
import { buildContextUpdate } from "./contextDiff";

describe("project context", () => {
  it("includes the whole active library and last approved page without mutating the project", () => {
    const project = createProject();
    project.pages = [
      {
        ...emptyVisual("page"),
        activeVersionId: "draft",
        versions: [
          {
            id: "approved",
            assetId: "art",
            approved: true,
            createdAt: "2026-01-01",
          },
          {
            id: "draft",
            assetId: "draft-art",
            approved: false,
            createdAt: "2026-02-01",
          },
        ],
      },
    ];
    project.assets.art = {
      id: "art",
      path: "assets/art.png",
      mime: "image/png",
      width: 10,
      height: 10,
    };
    const before = structuredClone(project);
    const context = buildProjectContext(project, {
      solutions: [
        solutionSchema.parse({ id: "active", name: "Active" }),
        solutionSchema.parse({
          id: "archived",
          name: "Archived",
          status: "archived",
        }),
      ],
    });
    expect(context.sections.visualLibrary.map((entry) => entry.id)).toEqual([
      "active",
    ]);
    expect(context.attachments.map((entry) => entry.assetId)).toEqual(["art"]);
    expect(context.sections.pages[0].data).toMatchObject({
      activeVersionId: "draft",
      approvedVersion: { id: "approved" },
    });
    expect(project).toEqual(before);
    expect(context.instructions).toContain("Не начинай генерацию");
    expect(context.instructions).toContain("Wait for the user's selection");
    expect(projectContextSchema.safeParse(context).success).toBe(true);
  });

  it("rejects duplicate filenames and missing image references", () => {
    const context = buildProjectContext(createProject(), { solutions: [] });
    context.attachments = ["a", "b"].map((key) => ({
      key,
      assetId: key,
      source: "project",
      filename: "images/same.png",
      roles: [key],
    }));
    expect(projectContextSchema.safeParse(context).success).toBe(false);
    context.attachments = [];
    context.sections.style[0].imageKeys = ["missing"];
    expect(projectContextSchema.safeParse(context).success).toBe(false);
  });

  it("provides semantic defaults for legacy solutions", () => {
    expect(solutionSchema.parse({ id: "old", name: "Old" })).toMatchObject({
      artisticPurpose: "",
      pacing: "",
      emotionalEffect: "",
      compatibility: "",
      limitations: "",
    });
  });
  it("bases exported continuity on approved art rather than the selected draft", () => {
    const project = createProject();
    project.assets.art = {
      id: "art",
      path: "assets/art.png",
      mime: "image/png",
      width: 10,
      height: 10,
    };
    project.pages = [
      {
        ...emptyVisual("one"),
        activeVersionId: "draft",
        versions: [
          {
            id: "approved",
            assetId: "art",
            approved: true,
            createdAt: "one",
            finalState: "Glass in right hand",
          },
          {
            id: "draft",
            assetId: "art",
            approved: false,
            createdAt: "two",
            finalState: "Glass lost",
          },
        ],
      },
      emptyVisual("two"),
    ];
    const context = buildProjectContext(project, { solutions: [] });
    expect(context.sections.continuity[1].data).toMatchObject({
      snapshot: {
        source: { versionId: "approved", finalState: "Glass in right hand" },
      },
    });
  });
});

describe("context updates", () => {
  it("falls back to full without a compatible base and emits deletions against an exact base", () => {
    const full = buildProjectContext(createProject(), { solutions: [] });
    const current = {
      exportId: full.manifest.exportId,
      projectId: full.manifest.projectId,
      formatVersion: 1 as const,
      entities: { "style:default": "new" },
      images: {},
    };
    expect(buildContextUpdate(full, undefined, current)).toBe(full);
    const previous = {
      ...current,
      exportId: "previous",
      entities: { "style:default": "old", "visualLibrary:deleted": "old" },
    };
    const update = buildContextUpdate(full, previous, current)!;
    expect(update.manifest.mode).toBe("update");
    expect(update.manifest.baseExportId).toBe("previous");
    expect(update.deletedEntityKeys).toEqual(["visualLibrary:deleted"]);
    expect(buildContextUpdate(full, current, current)).toBeNull();
    expect(
      buildContextUpdate(
        full,
        { ...current, entities: { ...current.entities, protocol: "old" } },
        { ...current, entities: { ...current.entities, protocol: "new" } },
      ),
    ).not.toBeNull();
  });
});
