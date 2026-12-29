import type { Lettering } from "../../shared/model";
import { fontFamilyFor } from "./fonts";

function paragraphLines(
  paragraph: string,
  width: number,
  measure: (text: string) => number,
) {
  let count = 1;
  let line = "";
  for (const token of paragraph.match(/\S+\s*|\s+/g) ?? []) {
    if (measure(line + token.trimEnd()) <= width) {
      line += token;
      continue;
    }
    if (line.trim()) {
      count++;
      line = "";
    }
    for (const character of token.trim()) {
      if (line && measure(line + character) > width) {
        count++;
        line = "";
      }
      line += character;
    }
    line += token.endsWith(" ") ? " " : "";
  }
  return count;
}

export function measureLettering(
  t: Pick<Lettering, "text" | "style" | "kind">,
  maxWidth: number,
) {
  const context =
    typeof document === "undefined"
      ? null
      : document.createElement("canvas").getContext("2d");
  if (context)
    context.font = `${t.style.fontSize}px "${fontFamilyFor(t.style.fontId)}"`;
  // shortcut: non-browser imports estimate glyph widths; the editor uses the actual font.
  const measure = (text: string) =>
    context
      ? context.measureText(text).width
      : Array.from(text).length * t.style.fontSize * 0.6;
  const padding = t.kind === "sfx" ? 2 : 12;
  const natural = Math.max(...t.text.split("\n").map(measure));
  const width = Math.min(
    maxWidth,
    Math.max(padding * 2 + 1, Math.ceil(natural) + padding * 2),
  );
  const lines = t.text
    .split("\n")
    .reduce(
      (total, paragraph) =>
        total +
        paragraphLines(paragraph, Math.max(1, width - padding * 2), measure),
      0,
    );
  return {
    width,
    height: Math.ceil(lines * t.style.fontSize * 1.2) + padding * 2,
  };
}
