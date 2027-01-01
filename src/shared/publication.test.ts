import { expect, it } from "vitest";
import { activeVersion, createProject, emptyVisual } from "./model";
import { seriesSchema } from "./publicationSchema";
import {
  coverLettering,
  coverOptions,
  coverParticipants,
  coverPlan,
  coverPrompt,
  ensureCover,
  publicationVisuals,
} from "./publication";
import { projectSchema } from "./projectSchema";
import { continuitySource } from "./continuity";
import {
  addImage,
  includedPages,
  preparePrompt,
} from "../features/pages/pageWorkflow";

function fixture() {
  const project = createProject();
  project.pages = [emptyVisual("page-one"), emptyVisual("page-two")];
  project.pages[0].brief = "An ordinary story page.";
  project.publication = {
    issueNumber: 2,
    issueTitle: "A quiet evening",
    author: "Author",
    series: seriesSchema.parse({
      id: "series",
      name: "Quiet Stories",
      characters: [
        { id: "familiar", name: "Old Friend", firstIssue: 1 },
        { id: "debut", name: "Secret Newcomer", firstIssue: 2 },
      ],
    }),
  };
  ensureCover(project);
  project.assets.face = {
    id: "face",
    path: "assets/face.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  project.coverSettings!.illustration = "A glass with olives on the counter.";
  project.coverSettings!.participants = [
    {
      id: "first",
      name: "Old Friend",
      seriesCharacterId: "familiar",
      color: "#ed9021",
      recognition: "auto",
      visible: true,
      portraitAssetId: "face",
    },
    {
      id: "new",
      name: "Secret Newcomer",
      seriesCharacterId: "debut",
      color: "#ab57bb",
      recognition: "auto",
      visible: true,
      portraitAssetId: "face",
    },
  ];
  return project;
}
it("keeps cover inclusion independent from story continuity and export targets", () => {
  const project = fixture();
  expect(includedPages(project)).toHaveLength(2);
  expect(continuitySource(project, project.pages[0])).toBeNull();
  expect(publicationVisuals(project, "reader").map((page) => page.id)).toEqual([
    project.cover!.id,
    "page-one",
    "page-two",
  ]);
  expect(publicationVisuals(project, "images")).toHaveLength(3);
  expect(publicationVisuals(project, "video")).toHaveLength(2);
  project.coverSettings!.includeReader = false;
  project.coverSettings!.includeVideo = true;
  expect(publicationVisuals(project, "reader")).toHaveLength(2);
  expect(publicationVisuals(project, "video")[0].id).toBe(project.cover!.id);
});
it("bases familiar faces on earlier issues and respects spoiler overrides", () => {
  const project = fixture();
  expect(coverParticipants(project).map((slot) => slot.known)).toEqual([
    true,
    false,
  ]);
  project.publication!.issueNumber = 1;
  expect(coverParticipants(project).map((slot) => slot.known)).toEqual([
    false,
    false,
  ]);
  project.coverSettings!.participants[0].recognition = "known";
  expect(coverParticipants(project)[0].known).toBe(true);
  project.publication!.issueNumber = 3;
  project.coverSettings!.participants[1].recognition = "new";
  expect(coverParticipants(project)[1].known).toBe(false);
  project.coverSettings!.participants[0].visible = false;
  expect(coverParticipants(project)).toHaveLength(1);
});
it("does not leak a new participant's identity or require three cells", () => {
  const project = fixture(),
    assets: string[] = [];
  const prompt = coverPrompt(project, assets);
  expect(prompt).not.toContain("Secret Newcomer");
  expect(prompt).toContain("Old Friend");
  expect(prompt).toContain("exactly 2 small irregular cells");
  expect(assets).toEqual(["face"]);
  project.coverSettings!.participants = [];
  expect(coverPrompt(project, [])).toContain("exactly 0 small irregular cells");
});
it("captures cover metadata and lettering without using story-page or continuity rules", () => {
  const project = fixture(),
    cover = project.cover!;
  cover.letteringPlan = coverLettering(project);
  const prompt = preparePrompt(project, cover, false, "generate");
  expect(prompt.continuity).toBeUndefined();
  expect(prompt.coverPlan).toBe(coverPlan(project));
  expect(prompt.text).toContain("ONE COMIC ISSUE COVER");
  expect(prompt.text).toContain("NO LETTERING");
  expect(prompt.text).not.toContain("PAGE ART DIRECTION v3");
  addImage(
    project,
    cover,
    {
      id: "cover-art",
      path: "assets/cover.png",
      mime: "image/png",
      width: 1000,
      height: 1500,
    },
    true,
  );
  expect(
    activeVersion(cover)!.textLayers!.some(
      (layer) => layer.text === "Quiet Stories",
    ),
  ).toBe(true);
  const original = prompt.text;
  project.publication!.issueNumber = 4;
  expect(coverPlan(project)).not.toBe(prompt.coverPlan);
  expect(prompt.text).toBe(original);
  const loaded = projectSchema.parse(JSON.parse(JSON.stringify(project)));
  expect(loaded.cover!.versions).toHaveLength(1);
  expect(loaded.publication!.issueNumber).toBe(4);
});
it("validates portrait links and leaves legacy projects unchanged", () => {
  expect(projectSchema.parse(createProject()).cover).toBeUndefined();
  const project = fixture();
  project.coverSettings!.participants[0].portraitAssetId = "missing";
  expect(() => projectSchema.parse(project)).toThrow("не найден");
  project.coverSettings = coverOptions(createProject());
  project.cover!.id = project.pages[0].id;
  expect(() => projectSchema.parse(project)).toThrow("ID обложки");
});
