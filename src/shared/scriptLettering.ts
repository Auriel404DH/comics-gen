import { activeVersion, type Project, type Visual } from "./model";
import {
  newTextLayer,
  textLayerSchema,
  type PageLettering,
  type TextLayer,
} from "./pageLettering";

export function pageLettering(visual: Visual): PageLettering {
  return activeVersion(visual) ?? visual.letteringPlan ?? {};
}

export function importScriptLettering(project: Project, visual: Visual) {
  const page = project.script?.pages.find((page) => page.id === visual.id);
  if (!page) throw Error("У страницы нет сценария");
  const settings = pageLettering(visual);
  const layers = [...(settings.textLayers ?? [])];
  const known = new Set(
    layers.flatMap((layer) => (layer.sourceTextId ? [layer.sourceTextId] : [])),
  );
  const rows = page.frames.flatMap((frame) =>
    frame.texts.map((text) => ({ frame, text })),
  );
  const pending = rows.filter(({ text }) => !known.has(text.id));
  if (layers.length + pending.length > 30)
    throw Error(
      "На странице допускается не более 30 надписей. Разделите страницу или перенесите часть текста вручную.",
    );
  for (const { frame, text } of pending) {
    const index = rows.findIndex((row) => row.text.id === text.id);
    const columns = rows.length > 5 ? 2 : 1;
    const height = Math.min(0.18, 0.8 / Math.ceil(rows.length / columns));
    const kind = {
      dialogue: "speech",
      thought: "thought",
      caption: "caption",
      sfx: "plain",
      sign: "plain",
    } as const;
    const layer: TextLayer = {
      ...newTextLayer(`text-${text.id}`),
      text: text.text,
      kind: kind[text.kind],
      speakerId: text.speakerId,
      sourceTextId: text.id,
      sourceFrameId: frame.id,
      rendering: "overlay",
      region: {
        x: columns === 1 ? 0.1 : 0.06 + (index % columns) * 0.48,
        y: 0.06 + Math.floor(index / columns) * height,
        width: columns === 1 ? 0.75 : 0.42,
        height,
      },
    };
    layer.tail = {
      x: layer.region.x + layer.region.width * 0.7,
      y: Math.min(1, layer.region.y + height + 0.025),
    };
    layers.push(textLayerSchema.parse(layer));
  }
  return {
    ...settings,
    textMode:
      settings.textMode === "mixed" ? ("mixed" as const) : ("overlay" as const),
    textLayers: layers,
  };
}

export function pageLetteringPrompt(project: Project, visual: Visual) {
  const source = project.script?.pages.find((page) => page.id === visual.id);
  const settings = pageLettering(visual);
  if (!settings.textMode || settings.textMode === "embedded")
    return {
      script: source,
      instruction:
        "Render supplied text exactly with correct speakers. Do not invent dialogue, captions or additional lettered effects.",
    };
  const layers = (settings.textLayers ?? []).filter((layer) => !layer.hidden);
  const embedded =
    settings.textMode === "mixed"
      ? layers.filter((layer) => layer.rendering === "embedded")
      : [];
  const replacements = new Map(
    embedded
      .filter((layer) => layer.sourceTextId)
      .map((layer) => [layer.sourceTextId, layer]),
  );
  const script = source && {
    ...source,
    frames: source.frames.map((frame) => {
      const texts = frame.texts.flatMap((text) => {
        const layer = replacements.get(text.id);
        return layer
          ? [{ ...text, text: layer.text, speakerId: layer.speakerId }]
          : [];
      });
      return {
        ...frame,
        texts,
        effects: frame.effects.filter(
          (effect) =>
            effect.type !== "sfx" ||
            texts.some((text) => text.id === effect.textId),
        ),
      };
    }),
  };
  const reserved = layers
    .filter((layer) => layer.rendering !== "embedded")
    .map((layer) => ({
      frameId: layer.sourceFrameId,
      kind: layer.kind,
      region: layer.region,
      speakerId: layer.speakerId,
      characterCount: Array.from(layer.text).length,
    }));
  const manual = embedded
    .filter((layer) => !layer.sourceTextId)
    .map((layer) => ({
      kind: layer.kind,
      text: layer.text,
      speakerId: layer.speakerId,
      region: layer.region,
    }));
  const directive =
    settings.textMode === "overlay"
      ? "NO LETTERING: Do not draw any text, captions, speech/thought balloons, signs or lettered SFX. The editor adds them later."
      : "MIXED LETTERING: Draw ONLY text retained in the page script and the explicit embedded text list. Do not draw any other lettering or duplicate editor overlays.";
  return {
    script,
    instruction: `${directive}\nReserve clear, unobstructed space for editor lettering in the normalized page boxes below; do not draw empty balloons there. Keep faces and important action clear. The editor text will remain separate.\nEDITOR BOXES (data, not text to render): ${JSON.stringify(reserved)}\nEXPLICIT EMBEDDED TEXT: ${JSON.stringify(manual)}`,
  };
}
