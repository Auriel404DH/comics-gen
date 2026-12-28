import path from "node:path";
import {
  createProject,
  makeFrame,
  makePage,
  type Project,
  type Style,
} from "../../src/shared/model";
import { curvedPanelPath } from "../../src/features/pages/panelPath";
import { borderPreset } from "../../src/features/pages/panelBorder";

export const sourceDirectory = path.resolve("tests/fixtures/production");
export const outputDirectory = path.resolve("out/production-test");
export const sharedAction =
  "The red-haired woman pours tea from a plain black kettle into one blue cup. The blonde woman waits with one hand beside the cup.";
export function productionProject(style: Style): Project {
  const p = createProject();
  p.id = `production-${style.id}`;
  p.style = structuredClone(style);
  // The historical production artwork was generated without style-image attachments.
  p.style.exampleAssetIds = [];
  p.styleLocked = true;
  p.story = {
    title: `Tea at Closing Time — ${style.name}`,
    idea: "Two adult friends share tea after closing a small cafe.",
    plot: "Pour tea, pass the cup, pause together.",
    setting: "A quiet cafe at night. A counter and one muted violet wall.",
    details:
      "One kettle and one cup. No decorative background props. Text remains a separate layer.",
    assetIds: [],
    locations: [
      {
        id: "cafe",
        name: "Cafe",
        description:
          "One flat muted violet wall and a dark counter; large empty background.",
        assetIds: [],
      },
    ],
    characters: [
      {
        id: "a",
        name: "Ada",
        description:
          "Adult woman, 20, angular face, heavy eyelids; shoulder-length rough red hair with broad yellow sections; dark leather jacket and dark shirt.",
        assetIds: [],
      },
      {
        id: "b",
        name: "Bea",
        description:
          "Slim adult woman, 20; shoulder-length pale-blonde hair, asymmetric fringe; one long blue-feather earring; worn denim vest over a white top.",
        assetIds: [],
      },
    ],
  };
  const frames = [
    {
      id: "shared",
      action: sharedAction,
      composition:
        "Medium side view, both women at the counter, kettle and cup clearly separated. No look at the viewer.",
      characterIds: ["a", "b"],
      panelRole: "action" as const,
    },
    {
      id: "profile",
      action:
        "The red-haired woman passes the blue cup to the blonde woman; their hands meet around the cup.",
      composition:
        "Close side profile, both women visible from the chest up; leave the top third quiet.",
      characterIds: ["a", "b"],
      panelRole: "dialogue" as const,
    },
    {
      id: "reaction",
      action:
        "The blonde woman holds the blue cup near her chest. The red-haired woman watches her quietly.",
      composition:
        "Reverse three-quarter view from behind the red-haired woman; her red-and-yellow hair occupies the near left edge.",
      characterIds: ["a", "b"],
      panelRole: "reaction" as const,
    },
    {
      id: "minimal",
      action:
        "The red-haired woman sets the black kettle down beside the blue cup.",
      composition:
        "Low close side view, only one hand, jacket sleeve, kettle and cup visible. Large empty off-white background.",
      characterIds: ["a"],
      panelRole: "detail" as const,
    },
  ];
  for (const f of frames)
    p.frames[f.id] = makeFrame({
      ...f,
      locationIds: f.id === "minimal" ? [] : ["cafe"],
      texts:
        f.id === "shared"
          ? [
              {
                id: "caption",
                kind: "caption",
                text: "After closing, there was time for tea.",
              },
            ]
          : [],
    });
  p.pages = [makePage("comparison", ["shared"], "custom")];
  p.pages[0].panelLayouts = {
    shared: {
      x: 32,
      y: 120,
      width: 1016,
      height: 680,
      shape: "rectangle",
      ...borderPreset("thin", 4),
      borderWidth: 2,
      borderColor: "#171717",
      zIndex: 0,
    },
  };
  if (style.id === "ink-creatures") {
    p.pages.push(
      makePage("sequence", ["profile", "reaction"], "cinema-2"),
      makePage("geometry", ["minimal"], "custom"),
    );
    p.frames.correction = makeFrame({
      ...frames[0],
      id: "correction",
      locationIds: ["cafe"],
      texts: [],
    });
    p.pages.push(makePage("correction-page", ["correction"], "custom"));
    p.pages[3].panelLayouts = {
      correction: structuredClone(p.pages[0].panelLayouts.shared),
    };
    p.pages[2].panelLayouts = {
      minimal: {
        x: 32,
        y: 160,
        width: 1016,
        height: 700,
        shape: "path",
        path: curvedPanelPath(),
        ...borderPreset("rough-ink", 11),
        borderWidth: 9,
        borderColor: "#171717",
        zIndex: 0,
      },
    };
  } else
    for (const id of ["profile", "reaction", "minimal"]) delete p.frames[id];
  return p;
}
