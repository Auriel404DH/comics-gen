import { expect, it, vi } from "vitest";
import Konva from "konva";
import {
  createProject,
  makeFrame,
  makePage,
  type Project,
} from "../../shared/model";
import { addVariant } from "../frames/variantCommands";
import { buildScene } from "./buildScene";
import { bindContentDragging } from "./contentDragging";
import { bindPanelTransform } from "./panelTransform";
import { bindLetteringTransform } from "./letteringTransform";
import { bindSceneSelection } from "./sceneSelection";

const state = vi.hoisted(() => ({ project: null as Project | null }));
vi.mock("../projects/projectStore", () => ({
  changeProject: (work: (p: Project) => Project) => {
    state.project = work(structuredClone(state.project!));
    return true;
  },
}));

function fixture() {
  let project = createProject();
  const page = makePage("page", ["frame"]);
  page.templateId = "custom";
  page.panelLayouts = {
    frame: {
      x: 100,
      y: 200,
      width: 400,
      height: 600,
      shape: "rectangle",
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: 0,
    },
  };
  project.pages = [page];
  project.frames.frame = makeFrame({
    id: "frame",
    action: "Wait",
    composition: "Medium",
    characterIds: [],
    locationIds: [],
    texts: [{ id: "text", kind: "dialogue", text: "Hello" }],
  });
  project = addVariant(project, "frame", {
    id: "asset",
    path: "assets/image.png",
    mime: "image/png",
    width: 400,
    height: 600,
  });
  const variant = project.frames.frame.variants[0];
  variant.lettering[0].id = "text";
  variant.lettering[0].rect = { x: 0.1, y: 0.1, width: 0.3, height: 0.2 };
  variant.lettering[0].tail = { x: 0.5, y: 0.6 };
  const scene = buildScene(project, "page", { includeText: true });
  scene.panels[0].imageRect = { x: 80, y: 170, width: 440, height: 660 };
  state.project = project;

  // Real Konva nodes and events; only the canvas-backed stage/layer rendering is replaced.
  const root = new Konva.Group();
  const layer = Object.assign(new Konva.Group(), {
    draw: vi.fn(),
    batchDraw: vi.fn(),
  });
  root.add(layer);
  const stage = Object.assign(root, {
    getLayers: () => [layer],
  }) as unknown as Konva.Stage;
  const panel = new Konva.Group({
    name: "panel",
    frameId: "frame",
    x: 100,
    y: 200,
  });
  const image = new Konva.Rect({
    name: "panel-image",
    frameId: "frame",
    x: -20,
    y: -30,
  });
  const text = new Konva.Group({
    name: "lettering",
    frameId: "frame",
    textId: "text",
    x: 40,
    y: 60,
  });
  layer.add(panel);
  panel.add(image, text);
  return { stage, layer, panel, image, text, scene };
}
const currentVariant = () => state.project!.frames.frame.variants[0];

it("keeps crop offsets and clamps dragged text to its panel", () => {
  const { stage, image, text, scene } = fixture();
  bindContentDragging(stage, scene, false, "frame");
  expect(image.draggable()).toBe(true);
  image.position({ x: 10, y: -70 });
  image.fire("dragend");
  expect(currentVariant().crop).toEqual({
    scale: 1,
    offsetX: 30,
    offsetY: -40,
  });
  text.position({ x: 999, y: -20 });
  text.fire("dragend");
  expect(currentVariant().lettering[0].rect).toEqual({
    x: 0.7,
    y: 0,
    width: 0.3,
    height: 0.2,
  });
});

it("disables content dragging in composition mode and crop dragging when text is selected", () => {
  const { stage, image, text, scene } = fixture();
  bindContentDragging(stage, scene, true, "frame");
  expect(image.draggable()).toBe(false);
  expect(text.draggable()).toBe(false);
  bindContentDragging(stage, scene, false, "frame", "text");
  expect(image.draggable()).toBe(false);
  expect(text.draggable()).toBe(true);
});

it.each([true, false])(
  "moves and resizes panel geometry with snap=%s",
  (snap) => {
    const { stage, layer, panel, scene } = fixture();
    bindPanelTransform(stage, scene, "page", "frame", snap, 0.5);
    panel.position({ x: 113, y: 217 });
    panel.fire("dragmove");
    panel.fire("dragend");
    expect(state.project!.pages[0].panelLayouts!.frame).toMatchObject({
      x: snap ? 108 : 113,
      y: snap ? 216 : 217,
      width: 400,
      height: 600,
    });
    const proxy = layer
      .getChildren()
      .find((node) => node instanceof Konva.Rect)!;
    proxy.scale({ x: 0.8, y: 0.7 });
    proxy.fire("transform");
    proxy.fire("transformend");
    expect(state.project!.pages[0].panelLayouts!.frame).toMatchObject({
      width: snap ? 324 : 320,
      height: 420,
    });
    const transformer = layer
      .getChildren()
      .find((node) => node instanceof Konva.Transformer)! as Konva.Transformer;
    const old = { x: 0, y: 0, width: 100, height: 100, rotation: 0 };
    expect(transformer.boundBoxFunc()(old, { ...old, width: 20 })).toBe(old);
  },
);

it("resizes selected lettering and constrains its tail without changing other content", () => {
  const { stage, layer, text, scene } = fixture();
  bindLetteringTransform(stage, scene, "frame", "text");
  text.position({ x: 80, y: 180 });
  text.scale({ x: 2, y: 3 });
  text.fire("transformend");
  const lettering = currentVariant().lettering[0];
  expect(lettering.rect.x).toBe(0.2);
  expect(lettering.rect.y).toBe(0.3);
  expect(lettering.rect.width).toBeCloseTo(0.6);
  expect(lettering.rect.height).toBeCloseTo(0.6);
  const tail = layer
    .getChildren()
    .find((node) => node instanceof Konva.Circle)!;
  tail.position({ x: 0, y: 1000 });
  tail.fire("dragend");
  expect(currentVariant().lettering[0].tail).toEqual({ x: 0, y: 1 });
  expect(currentVariant().crop).toEqual({ scale: 1, offsetX: 0, offsetY: 0 });
  expect(currentVariant().lettering[0].text).toBe("Hello");
});

it("selects a frame and text through nested shapes and ignores the background", () => {
  const { stage, text } = fixture();
  const select = vi.fn();
  bindSceneSelection(stage, select);
  const shape = new Konva.Rect();
  text.add(shape);
  shape.fire("click", {}, true);
  expect(select).toHaveBeenLastCalledWith("frame", "text");
  stage.fire("tap");
  expect(select).toHaveBeenCalledTimes(1);
});
