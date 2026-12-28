import type { PanelPromptContext } from "./panelPromptContext";
import type { PromptReference } from "../../shared/promptSchema";
import { availableCorrections } from "./promptCorrections";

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
  return join([
    `Panel: ${Math.round(g.width)} × ${Math.round(g.height)} bounding box, aspect ${g.aspectRatio.toFixed(3)}, ${g.orientation}, ${g.shape} mask. Keep essential action clear of cut edges; use the nearest supported proportions.`,
    g.safeArea
      ? `Safe area (normalized bounding box): ${JSON.stringify(g.safeArea)}. Prefer faces, active hands and important objects here; intentional artistic cropping is allowed. Geometry guides are not artwork; do not copy their colors, labels or lines.`
      : undefined,
  ]);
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
