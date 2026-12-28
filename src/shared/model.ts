import type { ArtisticProfile } from "./artisticProfileSchema";
import type { PromptConfig, PromptRecord } from "./promptSchema";
import type { FrameVisual } from "./frameVisualSchema";
import type { PanelPath, PanelBorder, PanelElement } from "./panelEngineSchema";
import type { FrameLoop } from "./loopSchema";
export type Id = string;
export type Rect = { x: number; y: number; width: number; height: number };
export type Asset = {
  geometryFor?: { frameId: Id; signature: string };
  id: Id;
  path: string;
  mime: string;
  width: number;
  height: number;
  previewPath?: string;
  thumbnailPath?: string;
  editorPath?: string;
};
export type TextKind = "dialogue" | "caption" | "sfx";
export type TextStyle = {
  fontId: Id;
  fontSize: number;
  color: string;
  align: "left" | "center" | "right";
  outlineColor: string;
  outlineWidth: number;
  background: string;
  borderColor: string;
  borderWidth: number;
};
export type Lettering = {
  clipToPanel?: boolean;
  id: Id;
  sourceTextId?: Id;
  kind: TextKind;
  text: string;
  rect: Rect;
  tail?: { x: number; y: number };
  style: TextStyle;
};
export type Variant = {
  cropBasis?: string;
  cropHistory?: Array<{ crop: Variant["crop"]; basis?: string }>;
  elements?: PanelElement[];
  review?: "imported" | "approved" | "rejected" | "needs-refinement";
  excludeFromReferences?: boolean;
  generation?: {
    importedAt: string;
    frameId: Id;
    prompt?: PromptRecord;
    staleAtImport?: boolean;
  };
  id: Id;
  assetId: Id;
  crop: { scale: number; offsetX: number; offsetY: number };
  lettering: Lettering[];
};
export type Character = {
  id: Id;
  name: string;
  description: string;
  assetIds: Id[];
};
export type Location = Character;
export type ScriptText = {
  id: Id;
  kind: TextKind;
  text: string;
  speakerId?: Id;
};
export type PromptDraft = {
  recordId?: Id;
  text: string;
  sourceRevision: number;
  manuallyEdited: boolean;
  config?: PromptConfig;
};
export type Frame = FrameVisual & {
  loop?: FrameLoop;
  geometryReferenceId?: Id;
  promptHistory?: PromptRecord[];
  id: Id;
  action: string;
  composition: string;
  characterIds: Id[];
  locationIds: Id[];
  texts: ScriptText[];
  variants: Variant[];
  activeVariantId?: Id;
  prompt: PromptDraft;
  referenceIds: Id[];
};
export type PanelLayout = Rect & {
  path?: PanelPath;
  border?: PanelBorder;
  safeInset?: number;
  role?: "base" | "inset" | "overlay";
  shape: "rectangle" | "ellipse" | "slant" | "polygon" | "path";
  points?: { x: number; y: number }[];
  borderWidth: number;
  borderColor: string;
  zIndex: number;
};
export type LayoutPreset = {
  id: Id;
  name: string;
  panels: PanelLayout[];
  background: string;
  margin: number;
  gutter: number;
};
export type Page = {
  lockedFrameIds?: Id[];
  layoutHistory?: Array<LayoutPreset & { frameIds: Id[]; seed?: number }>;
  layoutNeedsAdaptation?: boolean;
  layoutGeneration?: { seed: number; name: string };
  panelLayouts?: Record<Id, PanelLayout>;
  id: Id;
  templateId: string;
  frameIds: Id[];
  background: string;
  margin: number;
  gutter: number;
};
export type Style = {
  profile?: ArtisticProfile;
  id: Id;
  name: string;
  description: string;
  exampleAssetIds: Id[];
  letteringDefaults: Record<TextKind, TextStyle>;
};
export type Story = {
  title: string;
  idea: string;
  plot: string;
  setting: string;
  details: string;
  requestedFrameRange?: { min: number; max: number };
  characters: Character[];
  locations: Location[];
  assetIds: Id[];
};
export type ScriptFrame = Pick<
  Frame,
  | "id"
  | "action"
  | "composition"
  | "characterIds"
  | "locationIds"
  | "texts"
  | keyof FrameVisual
>;
export type ScriptPage = { id: Id; templateId?: string; frames: ScriptFrame[] };
export type VariantTextOverride = {
  frameId: Id;
  variantId: Id;
  textId: Id;
  text: string;
};
export type ScriptDocument = {
  scenarioId?: string;
  schemaVersion: 1;
  comicId: Id;
  baseExchangeRevision: number | null;
  style: Style;
  story: Story;
  pages: ScriptPage[];
  variantTextOverrides: VariantTextOverride[];
};
export type ExchangeState = {
  scenarioId?: string;
  sourceComicId?: string;
  revision: number;
  lastAccepted: ScriptDocument | null;
  lastExported: ScriptDocument | null;
};
export type TrashItem = {
  id: Id;
  kind: "page" | "frame" | "variant";
  deletedAt: string;
  parentId?: Id;
  index: number;
  page?: Page;
  frames?: Frame[];
  frame?: Frame;
  variant?: Variant;
};
export type Project = {
  layoutPresets?: LayoutPreset[];
  library?: {
    status: "active" | "completed" | "archived" | "trashed";
    previousStatus?: "active" | "completed" | "archived";
    updatedAt?: string;
    coverAssetId?: string;
  };
  schemaVersion: 1;
  id: Id;
  revision: number;
  story: Story;
  style: Style;
  styleLocked: boolean;
  pages: Page[];
  frames: Record<Id, Frame>;
  assets: Record<Id, Asset>;
  trash: TrashItem[];
  exchange: ExchangeState;
};
export const uid = () => globalThis.crypto.randomUUID();
export function defaultTextStyle(kind: TextKind): TextStyle {
  return {
    fontId: "comic-sans",
    fontSize: 30,
    color: kind === "sfx" ? "#f8dc65" : "#161616",
    align: "center",
    outlineColor: "#111111",
    outlineWidth: kind === "sfx" ? 2 : 0,
    background: kind === "sfx" ? "transparent" : "#ffffff",
    borderColor: "#171717",
    borderWidth: kind === "sfx" ? 0 : 2,
  };
}
export function defaultStyle(): Style {
  return {
    id: uid(),
    name: "Ink Comic",
    description:
      "Expressive ink comic illustration, clean bold outlines, limited warm palette, cinematic light.",
    exampleAssetIds: [],
    letteringDefaults: {
      dialogue: defaultTextStyle("dialogue"),
      caption: defaultTextStyle("caption"),
      sfx: defaultTextStyle("sfx"),
    },
  };
}
export function createProject(): Project {
  return {
    schemaVersion: 1,
    id: uid(),
    revision: 0,
    story: {
      title: "Untitled story",
      idea: "",
      plot: "",
      setting: "",
      details: "",
      characters: [],
      locations: [],
      assetIds: [],
    },
    style: defaultStyle(),
    styleLocked: false,
    pages: [],
    frames: {},
    assets: {},
    trash: [],
    exchange: { revision: 0, lastAccepted: null, lastExported: null },
  };
}
export function makeFrame(f: ScriptFrame): Frame {
  return {
    ...structuredClone(f),
    variants: [],
    prompt: { text: "", sourceRevision: 0, manuallyEdited: false },
    referenceIds: [],
  };
}
export function makePage(id: Id, frameIds: Id[], templateId?: string): Page {
  return {
    id,
    frameIds,
    templateId: templateId ?? `grid-${frameIds.length}`,
    background: "#ffffff",
    margin: 32,
    gutter: 20,
  };
}
