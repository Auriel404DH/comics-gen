import type { PanelPromptContext } from "./panelPromptContext";
import type { PromptReference } from "../../shared/promptSchema";
import { availableCorrections } from "./promptCorrections";
import type { Point } from "../pages/panelContour";

const outputRule =
  "One narrative comic panel, no text, no speech bubbles, no captions or sound effect lettering. Do not draw the panel border or technical mask.";
function join(parts: Array<string | undefined>): string {
  return [
    ...new Set(parts.map((s) => s?.trim()).filter((s): s is string => !!s)),
  ].join("\n");
}
export function formatReferences(references: PromptReference[]): string {
  return references
    .map(
      (r, i) =>
        `Reference ${i + 1} — ${r.role}${r.entityId ? ` (${r.entityId})` : ""}: ${r.instruction ?? "Use only for its stated role."}`,
    )
    .join("\n");
}
function formatObservation(c: PanelPromptContext): string {
  return join([
    c.composition,
    c.visual.shotType ? `View: ${c.visual.shotType}.` : undefined,
    c.visual.cameraAngle ? `Angle: ${c.visual.cameraAngle}.` : undefined,
  ]);
}
function formatGeometry(c: PanelPromptContext): string | undefined {
  if (!c.geometry) return undefined;
  const g = c.geometry;
  const crop =
    g.aspectRatio >= 1
      ? {
          x: 0,
          y: (1 - 1 / g.aspectRatio) / 2,
          width: 1,
          height: 1 / g.aspectRatio,
        }
      : { x: (1 - g.aspectRatio) / 2, y: 0, width: g.aspectRatio, height: 1 };
  const squareSafe = g.safeArea && {
    x: crop.x + g.safeArea.x * crop.width,
    y: crop.y + g.safeArea.y * crop.height,
    width: g.safeArea.width * crop.width,
    height: g.safeArea.height * crop.height,
  };
  return join([
    `Panel: ${Math.round(g.width)} × ${Math.round(g.height)} bounding box, aspect ${g.aspectRatio.toFixed(3)}, ${g.orientation}, ${g.shape} mask. Keep essential action clear of cut edges; use the nearest supported proportions.`,
    "Geometry coordinates are normalized to the panel bounding box: (0,0) top-left, (1,1) bottom-right. They describe the visible region, not marks to paint.",
    g.contour ? `Visible contour: ${formatContour(g.contour)}.` : undefined,
    ...g.occluders.map(
      (points, i) =>
        `Foreground occlusion ${i + 1}: ${formatContour(points)}. Content behind it is hidden.`,
    ),
    g.safeArea
      ? `Safe area (normalized bounding box): ${roundedJson(g.safeArea)}. Keep complete faces, active hands, weapons and the essential interaction here. Adapt framing and subject scale to fit; nonessential body parts may extend beyond it.`
      : "No reliable safe rectangle exists. Use the actual contour and a Geometry Reference to arrange essential subjects inside the visible region.",
    "Outside the visible contour, behind foreground occlusions and in surplus crop margins: expendable background only, no important anatomy, weapons or story objects. Fill the entire source canvas with continuous scene artwork; do not draw blank wedges, the mask or geometry guides.",
    `If generating a square source, the editor's default centered cover crop shows only this region of that source. Square-source visible crop: ${roundedJson(crop)}.`,
    squareSafe
      ? `Square-source safe area: ${roundedJson(squareSafe)}. Place essential subjects here when using a square canvas. A different source aspect ratio or manual pan/zoom requires adapting this crop.`
      : undefined,
  ]);
}
function roundedJson(value: unknown) {
  return JSON.stringify(value, (_key, v) =>
    typeof v === "number" ? Number(v.toFixed(4)) : v,
  );
}
function formatContour(points: Point[]) {
  return points.length <= 16
    ? roundedJson(points.map((point) => [point.x, point.y]))
    : "complex curved contour; attach a Geometry Reference for its exact shape";
}
export function formatPanelPrompt(c: PanelPromptContext): string {
  const cfg = c.config,
    profile = c.style.profile;
  const characters = c.characters.map(
    (ch) =>
      `${cfg.includeNames && ch.name ? `${ch.name}: ` : ""}${ch.description}`,
  );
  const geometry = formatGeometry(c);
  const references = formatReferences(c.references);
  if (cfg.mode === "refine") {
    const fixes = availableCorrections(c.style)
      .filter((f) => cfg.corrections?.includes(f.id))
      .map((f) => f.text);
    return join([
      c.hasPrevious
        ? "Refine Reference 1, the active panel image."
        : "No active image is available for refinement.",
      `Change: ${join([cfg.notes, ...fixes]) || "Only the requested details."}`,
      `Preserve: ${cfg.preserve?.trim() || "Character identity, clothing, artistic technique, material texture and established color relationships."}`,
      c.action ? `Keep the narrative action: ${c.action}` : undefined,
      geometry,
      outputRule,
      references,
    ]);
  }
  const expanded = cfg.detail !== "compact" && cfg.detail !== undefined;
  const relevantRules =
    expanded && profile
      ? [
          profile.rules.face,
          profile.rules.contours,
          profile.rules.color,
          profile.rules.detailEconomy,
        ]
      : [];
  return join([
    profile?.visualCode || c.style.description,
    ...characters,
    c.action,
    formatObservation(c),
    ...c.locations.map((l) => l.description),
    geometry,
    cfg.notes,
    ...relevantRules,
    cfg.detail === "full-context" ? profile?.specification : undefined,
    cfg.detail === "full-context" ? c.setting : undefined,
    cfg.detail === "full-context" ? c.details : undefined,
    outputRule,
    references,
  ]);
}
