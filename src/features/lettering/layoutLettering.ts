import {
  uid,
  type ScriptText,
  type Style,
  type Rect,
  type Lettering,
} from "../../shared/model";
export function layoutLettering(
  texts: ScriptText[],
  style: Style,
  frame: Rect,
): Lettering[] {
  const items = texts.filter((t) => t.text.trim());
  return items.map((t, i) => {
    const font = style.letteringDefaults[t.kind];
    const width = 0.78,
      height = Math.min(
        0.23,
        Math.max(
          0.09,
          (Math.ceil(
            t.text.length /
              Math.max(8, (frame.width * 0.7) / (font.fontSize * 0.55)),
          ) *
            (font.fontSize * 1.2) +
            28) /
            frame.height,
        ),
      );
    const y = 0.04 + i * (height + 0.025);
    return {
      id: uid(),
      sourceTextId: t.id,
      kind: t.kind,
      text: t.text,
      rect: { x: 0.08, y: Math.min(0.85, y), width, height },
      tail:
        t.kind === "dialogue"
          ? { x: 0.35, y: Math.min(0.98, y + height + 0.07) }
          : undefined,
      style: structuredClone(font),
    };
  });
}
export function textOverflows(t: Lettering, frame: Rect): boolean {
  const width = t.rect.width * frame.width - 24,
    height = t.rect.height * frame.height - 18;
  const lines = Math.max(
    t.text.split("\n").length,
    Math.ceil(t.text.length / Math.max(1, width / (t.style.fontSize * 0.55))),
  );
  return (
    lines * t.style.fontSize * 1.2 > height ||
    t.rect.y + t.rect.height > 1 ||
    t.rect.x + t.rect.width > 1
  );
}
