import { expect, it } from "vitest";
import { createProject, emptyVisual } from "./model";
import { projectSchema } from "./projectSchema";
import {
  continuitySnapshot,
  continuitySource,
  continuityStatus,
  promptContinuityChanges,
  reviewContinuity,
} from "./continuity";
import { preparePrompt, selectVersion } from "../features/pages/pageWorkflow";

function fixture() {
  const project = createProject();
  for (const id of ["first", "second", "alternative"])
    project.assets[id] = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: 1000,
      height: 1600,
    };
  const first = {
    ...emptyVisual("page-one"),
    brief: "A traveler starts turning.",
    activeVersionId: "v1",
    versions: [
      {
        id: "v1",
        assetId: "first",
        createdAt: new Date().toISOString(),
        approved: true,
        finalState: "He has just started to turn.",
        endMemory: {
          notes: "Check the distant doorway.",
          facts: [
            {
              id: "coat",
              subject: "Traveler",
              category: "clothing" as const,
              text: "The coat remains unbuttoned.",
              certainty: "confirmed" as const,
            },
            {
              id: "glass",
              subject: "Traveler",
              category: "objects" as const,
              text: "The glass is in his left hand.",
              certainty: "confirmed" as const,
            },
            {
              id: "look",
              subject: "Traveler",
              category: "emotion" as const,
              text: "He may be surprised.",
              certainty: "assumed" as const,
            },
          ],
        },
      },
    ],
  };
  const second = {
    ...emptyVisual("page-two"),
    brief: "Continue the turn without resetting the hands.",
    activeVersionId: "v2",
    versions: [
      {
        id: "v2",
        assetId: "second",
        createdAt: new Date().toISOString(),
        approved: false,
      },
    ],
  };
  project.pages = [first, second];
  return project;
}
it("keeps independent snapshots and marks a changed previous memory as stale", () => {
  const project = fixture(),
    page = project.pages[1];
  expect(continuityStatus(project, page).state).toBe("unreviewed");
  page.continuityReview = reviewContinuity(project, page);
  expect(continuityStatus(project, page).state).toBe("current");
  project.pages[0].versions[0].endMemory!.facts[1].text =
    "The glass is now on the table.";
  expect(continuityStatus(project, page).state).toBe("stale");
  expect(page.continuityReview.source!.memory.facts[1].text).toBe(
    "The glass is in his left hand.",
  );
});
it("detects reordering, exclusion and version changes without silently retargeting a review", () => {
  const project = fixture(),
    page = project.pages[1];
  page.continuityReview = reviewContinuity(project, page);
  project.pages.reverse();
  expect(continuitySource(project, page)).toBeNull();
  expect(continuityStatus(project, page).state).toBe("stale");
  project.pages.reverse();
  project.pages[0].excluded = true;
  expect(continuityStatus(project, page).state).toBe("stale");
  project.pages[0].excluded = false;
  project.pages[0].versions.push({
    id: "alternate",
    assetId: "alternative",
    createdAt: new Date().toISOString(),
    approved: true,
  });
  selectVersion(project.pages[0], "alternate");
  expect(continuityStatus(project, page).reasons.join(" ")).toContain(
    "другая версия",
  );
});
it("checks the target version, its lettering and the current page plan", () => {
  const project = fixture(),
    page = project.pages[1];
  page.continuityReview = reviewContinuity(project, page);
  page.brief = "A deliberate change of location.";
  expect(continuityStatus(project, page).state).toBe("stale");
  page.continuityTransition = "He put the glass down before leaving.";
  page.continuityReview = reviewContinuity(project, page);
  page.versions[0].textMode = "overlay";
  expect(continuityStatus(project, page).reasons.join(" ")).toContain(
    "надписи",
  );
  page.continuityReview = reviewContinuity(project, page);
  page.versions.push({
    id: "target-new",
    assetId: "alternative",
    createdAt: new Date().toISOString(),
    approved: false,
  });
  selectVersion(page, "target-new");
  expect(continuityStatus(project, page).state).toBe("stale");
});
it("passes facts and uncertainty into new prompts while preserving old requests", () => {
  const project = fixture(),
    page = project.pages[1];
  page.continuityTransition =
    "A short pause; the glass stays in the same hand.";
  page.continuityReview = reviewContinuity(project, page);
  const record = preparePrompt(project, page, false, "generate");
  const original = record.text;
  expect(record.text).toContain("The coat remains unbuttoned.");
  expect(record.text).toContain("The glass is in his left hand.");
  expect(record.text).toContain('"tentative"');
  expect(record.text).toContain("He may be surprised.");
  expect(record.continuity!.reviewed).toBe(true);
  expect(record.assetIds).toContain("first");
  project.pages[0].versions[0].finalState = "The turn is finished.";
  page.continuityReview = reviewContinuity(project, page);
  expect(
    promptContinuityChanges(project, page, record.continuity!),
  ).not.toEqual([]);
  expect(record.text).toBe(original);
  expect(record.continuity!.source!.finalState).toBe(
    "He has just started to turn.",
  );
  expect(preparePrompt(project, page, false, "generate").text).toContain(
    "The turn is finished.",
  );
});
it("loads legacy final states, persists reviews and warns about unapproved sources", () => {
  const project = fixture(),
    page = project.pages[1];
  delete project.pages[0].versions[0].endMemory;
  project.pages[0].versions[0].approved = false;
  page.continuityReview = reviewContinuity(project, page);
  const loaded = projectSchema.parse(JSON.parse(JSON.stringify(project)));
  expect(continuityStatus(loaded, loaded.pages[1]).state).toBe("current");
  const snapshot = continuitySnapshot(loaded, loaded.pages[1]);
  expect(snapshot.source!.finalState).toBe("He has just started to turn.");
  expect(snapshot.source!.memory.facts).toEqual([]);
  expect(snapshot.warnings.join(" ")).toContain("не утверждена");
  expect(loaded.pages[0].versions[0].endMemory).toBeUndefined();
});
