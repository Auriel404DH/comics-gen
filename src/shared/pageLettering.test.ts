import { expect, it } from "vitest";
import { createProject } from "./model";
import { projectSchema } from "./projectSchema";
import { letteringSvg, newTextLayer, textLayerLayout } from "./pageLettering";

it("persists lettering per image version and leaves legacy projects unchanged", () => {
  const project = createProject();
  const version = {
    id: "v1",
    assetId: "image",
    createdAt: new Date().toISOString(),
    approved: false,
  };
  project.assets.image = {
    id: "image",
    path: "assets/image.png",
    mime: "image/png",
    width: 1000,
    height: 1600,
  };
  project.pages = [
    {
      id: "page",
      prompts: [],
      activeVersionId: "v1",
      versions: [
        { ...version, textMode: "overlay", textLayers: [newTextLayer("line")] },
        { ...version, id: "v2" },
      ],
    },
  ];
  const loaded = projectSchema.parse(JSON.parse(JSON.stringify(project)));
  expect(loaded.pages[0].versions[0].textLayers![0].text).toBe("Новая реплика");
  expect(loaded.pages[0].versions[1].textLayers).toBeUndefined();
  expect(projectSchema.parse(createProject()).pages).toEqual([]);
});

it("wraps long words, preserves explicit newlines and escapes markup", () => {
  const layer = { ...newTextLayer("line"), text: "Первая\nстрока" };
  expect(textLayerLayout(layer, 1.6).lines).toEqual(["Первая", "строка"]);
  layer.text = "abcdefghij".repeat(10);
  expect(textLayerLayout(layer, 1.6).lines.join("")).toBe(layer.text);
  layer.text = '<script>alert("x")</script>';
  expect(
    letteringSvg({ textMode: "overlay", textLayers: [layer] }, 1000, 1600),
  ).not.toContain("<script>");
});
