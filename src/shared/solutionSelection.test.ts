import { expect, it } from "vitest";
import { createProject, emptyVisual } from "./model";
import {
  newResource,
  type LibraryItem,
  type VisualSolution,
} from "./resourceSchema";
import { filterSolutions, recommendSolutions } from "./solutionSelection";

function item(id: string, fields: Partial<VisualSolution>): LibraryItem {
  const file = newResource("solution", id);
  if (file.kind !== "solution") throw Error();
  const solution = { ...file.definition, ...fields };
  return {
    kind: "solution",
    id,
    name: solution.name,
    description: solution.description,
    solution,
  };
}

it("searches tags, conditions and sources with type and status filters", () => {
  const items = [
    item("pause", {
      name: "Quiet inset",
      tags: ["Пауза"],
      whenToUse: "Waiting for a reaction",
      source: "My notebook",
      type: "rhythm",
      status: "favorite",
    }),
  ];
  expect(
    filterSolutions(items, {
      query: "ПАУЗА notebook",
      type: "rhythm",
      status: "favorite",
    }),
  ).toHaveLength(1);
  expect(
    filterSolutions(items, { query: "reaction", type: "angle", status: "" }),
  ).toEqual([]);
  expect(
    filterSolutions(items, { query: "", type: "", status: "archived" }),
  ).toEqual([]);
});

it("recommends at most two relevant techniques with reasons and no forced fallback", () => {
  const project = createProject();
  const page = emptyVisual("page");
  page.brief = "A quiet pause while waiting for the reaction.";
  project.pages = [page];
  const items = [
    item("pause", {
      name: "Quiet pause",
      tags: ["quiet", "pause"],
      whenToUse: "Waiting for a reaction",
    }),
    item("inset", { name: "Reaction inset", tags: ["reaction"] }),
    item("third", { name: "Waiting close-up", tags: ["waiting"] }),
    item("other", { name: "Fast chase", tags: ["speed", "motion"] }),
  ];
  const suggestions = recommendSolutions(project, page, items);
  expect(suggestions.map((result) => result.item.id)).toEqual([
    "pause",
    "inset",
  ]);
  expect(suggestions[0].reason).toContain("reaction");
  page.brief = "An empty landscape.";
  expect(recommendSolutions(project, page, items)).toEqual([]);
});

it("respects archives, manual exclusions, neighboring uses and avoidance conditions", () => {
  const project = createProject();
  const page = emptyVisual("current");
  page.brief = "A quiet pause in a crowd";
  const previous = emptyVisual("previous");
  const neighbor = item("neighbor", { name: "Quiet pause" });
  previous.visualSolutions = [neighbor.solution!];
  page.solutionPreferences = {
    autoSuggest: true,
    excludedIds: ["excluded"],
    purpose: "pause",
  };
  project.pages = [previous, page];
  const suggestions = recommendSolutions(project, page, [
    neighbor,
    item("excluded", { name: "Quiet pause" }),
    item("archive", { name: "Quiet pause", status: "archived" }),
    item("crowd", { name: "Quiet pause", avoid: "crowded scenes" }),
    item("safe", { name: "Quiet pause" }),
  ]);
  expect(suggestions.map((result) => result.item.id)).toEqual(["safe"]);
});
