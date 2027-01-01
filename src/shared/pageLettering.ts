import { z } from "zod";

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const position = z.number().min(0).max(1);
export const textLayerSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]+$/),
    text: z
      .string()
      .max(1000)
      .refine(
        (text) => !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text),
        "Недопустимый символ в надписи",
      ),
    kind: z.enum(["speech", "thought", "whisper", "shout", "caption", "plain"]),
    region: z
      .object({
        x: position,
        y: position,
        width: z.number().min(0.03).max(1),
        height: z.number().min(0.03).max(1),
      })
      .refine(
        (r) => r.x + r.width <= 1.00001 && r.y + r.height <= 1.00001,
        "Надпись выходит за страницу",
      ),
    font: z.enum(["Arial", "Georgia", "Courier New"]),
    fontSize: z.number().min(10).max(100),
    bold: z.boolean(),
    align: z.enum(["left", "center", "right"]),
    color,
    background: color,
    border: color,
    tail: z.object({ x: position, y: position }).optional(),
    hidden: z.boolean().optional(),
    rendering: z.enum(["overlay", "embedded"]).optional(),
    speakerId: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    sourceTextId: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    sourceFrameId: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    italic: z.boolean().optional(),
    lineHeight: z.number().min(1).max(2).optional(),
  })
  .strict();
export const pageLetteringSchema = z.object({
  textMode: z.enum(["embedded", "overlay", "mixed"]).optional(),
  textLayers: z
    .array(textLayerSchema)
    .max(30)
    .refine(
      (layers) =>
        new Set(layers.map((layer) => layer.id)).size === layers.length,
      "Повторяющийся ID надписи",
    )
    .refine((layers) => {
      const sourceIds = layers.flatMap((layer) =>
        layer.sourceTextId ? [layer.sourceTextId] : [],
      );
      return new Set(sourceIds).size === sourceIds.length;
    }, "Реплика сценария перенесена дважды")
    .optional(),
});
export type TextLayer = z.infer<typeof textLayerSchema>;
export type PageLettering = z.infer<typeof pageLetteringSchema>;
export const textKinds = {
  speech: "Речь",
  thought: "Мысль",
  whisper: "Шёпот",
  shout: "Крик",
  caption: "Авторская плашка",
  plain: "Без облачка / SFX",
};
export function newTextLayer(id: string): TextLayer {
  return {
    id,
    text: "Новая реплика",
    kind: "speech",
    region: { x: 0.1, y: 0.08, width: 0.4, height: 0.16 },
    font: "Arial",
    fontSize: 36,
    bold: false,
    align: "center",
    color: "#151515",
    background: "#ffffff",
    border: "#151515",
    tail: { x: 0.4, y: 0.3 },
  };
}
export function visibleTextLayers(page: PageLettering) {
  return page.textMode && page.textMode !== "embedded"
    ? (page.textLayers ?? []).filter(
        (layer) => !layer.hidden && layer.rendering !== "embedded",
      )
    : [];
}
function wrapText(text: string, capacity: number) {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .flatMap((paragraph) => {
      const lines: string[] = [];
      let line = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const characters = Array.from(word);
        if (
          line &&
          Array.from(line).length + characters.length + 1 > capacity
        ) {
          lines.push(line);
          line = "";
        }
        while (characters.length > capacity) {
          lines.push(characters.splice(0, capacity).join(""));
        }
        const rest = characters.join("");
        if (rest) line = line ? `${line} ${rest}` : rest;
      }
      return [...lines, line];
    });
}
export function textLayerLayout(layer: TextLayer, aspect: number) {
  const { x, y, width, height } = layer.region;
  const box = {
    x: x * 1000,
    y: y * 1000 * aspect,
    width: width * 1000,
    height: height * 1000 * aspect,
  };
  const inset = layer.kind === "plain" || layer.kind === "caption" ? 0.07 : 0.2;
  const innerWidth = box.width * (1 - 2 * inset);
  const innerHeight = box.height * (1 - 2 * inset);
  const lines = wrapText(
    layer.text,
    Math.max(1, Math.floor(innerWidth / (layer.fontSize * 0.65))),
  );
  return {
    ...box,
    inset,
    innerWidth,
    lines,
    fits:
      lines.length * layer.fontSize * (layer.lineHeight ?? 1.25) <= innerHeight,
  };
}
export function fitTextLayer(layer: TextLayer, aspect: number) {
  for (let fontSize = 100; fontSize >= 10; fontSize--)
    if (textLayerLayout({ ...layer, fontSize }, aspect).fits)
      return { ...layer, fontSize };
  return { ...layer, fontSize: 10 };
}
function escapeXml(text: string) {
  return text.replace(
    /[<>&"']/g,
    (character) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[character]!,
  );
}
function balloonShape(
  layer: TextLayer,
  box: ReturnType<typeof textLayerLayout>,
  aspect: number,
) {
  const { x, y, width: w, height: h } = box;
  const cx = x + w / 2,
    cy = y + h / 2;
  if (layer.kind === "plain") return "";
  if (layer.kind === "caption")
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`;
  if (layer.kind === "shout") {
    const points = Array.from({ length: 32 }, (_, index) => {
      const angle = (index * Math.PI) / 16;
      const scale = index % 2 ? 0.85 : 1;
      return `${cx + ((Math.cos(angle) * w) / 2) * scale},${cy + ((Math.sin(angle) * h) / 2) * scale}`;
    }).join(" ");
    return `<polygon points="${points}"/>`;
  }
  const tx =
    (layer.tail?.x ?? layer.region.x + layer.region.width * 0.75) * 1000;
  const ty =
    (layer.tail?.y ??
      Math.min(1, layer.region.y + layer.region.height + 0.05)) *
    1000 *
    aspect;
  const edge = Math.min(
    1,
    1 / Math.hypot((tx - cx) / (w / 2), (ty - cy) / (h / 2)),
  );
  const sx = cx + (tx - cx) * edge,
    sy = cy + (ty - cy) * edge;
  const tail =
    layer.kind === "thought"
      ? [0.35, 0.65, 0.9]
          .map(
            (ratio, index) =>
              `<circle cx="${sx + (tx - sx) * ratio}" cy="${sy + (ty - sy) * ratio}" r="${9 - index * 3}"/>`,
          )
          .join("")
      : `<path d="M ${cx - w * 0.07} ${cy} L ${tx} ${ty} L ${cx + w * 0.07} ${cy} Z"/>`;
  return `${tail}<ellipse cx="${cx}" cy="${cy}" rx="${w / 2}" ry="${h / 2}"/>`;
}
export function letteringSvg(
  page: PageLettering,
  width: number,
  height: number,
) {
  const aspect = height / width;
  const layers = visibleTextLayers(page)
    .map((layer, index) => {
      const box = textLayerLayout(layer, aspect);
      const left = box.x + box.width * box.inset;
      const top = box.y + box.height * box.inset;
      const lineHeight = layer.lineHeight ?? 1.25;
      const textTop =
        top +
        Math.max(
          0,
          (box.height * (1 - 2 * box.inset) -
            box.lines.length * layer.fontSize * lineHeight) /
            2,
        );
      const anchors = { left: "start", center: "middle", right: "end" };
      const offsets = { left: 0, center: 0.5, right: 1 };
      const text = box.lines
        .map(
          (line, lineIndex) =>
            `<text x="${left + box.innerWidth * offsets[layer.align]}" y="${textTop + layer.fontSize + lineIndex * layer.fontSize * lineHeight}" text-anchor="${anchors[layer.align]}" textLength="${Math.min(box.innerWidth, Array.from(line).length * layer.fontSize * 0.65)}" lengthAdjust="spacingAndGlyphs">${escapeXml(line)}</text>`,
        )
        .join("");
      return `<g><g fill="${layer.background}" stroke="${layer.border}" stroke-width="2" ${layer.kind === "whisper" ? 'stroke-dasharray="6 5"' : ""}>${balloonShape(layer, box, aspect)}</g><defs><clipPath id="letter-${index}"><rect x="${left}" y="${top}" width="${box.innerWidth}" height="${box.height * (1 - 2 * box.inset)}"/></clipPath></defs><g clip-path="url(#letter-${index})" fill="${layer.color}" font-family="${layer.font}" font-style="${layer.italic ? "italic" : "normal"}" font-size="${layer.fontSize}" font-weight="${layer.bold ? 700 : 400}">${text}</g></g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1000 ${1000 * aspect}">${layers}</svg>`;
}
