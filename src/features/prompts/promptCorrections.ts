import type { Style } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
type Correction = NonNullable<PromptConfig["corrections"]>[number];
export function availableCorrections(
  style: Style,
): Array<{ id: Correction; label: string; text: string }> {
  const entries: Array<{ id: Correction; label: string; text: string }> = [
    {
      id: "detail",
      label: "Слишком много деталей",
      text: "Reduce the scene to the character, action and essential environmental shapes. Preserve the artistic technique.",
    },
    {
      id: "poster",
      label: "Постерная композиция",
      text: "Use a candid observational angle, natural posture and asymmetric framing. Preserve the narrative action.",
    },
    {
      id: "style",
      label: "Неверный стиль",
      text: `Restore the selected artistic technique: ${style.profile?.visualCode ?? style.description}`,
    },
    {
      id: "identity",
      label: "Неузнаваемый персонаж",
      text: "Restore the character's recognizable face, hair, clothing and accessories using the character description and references.",
    },
  ];
  if (
    [
      "textured-paper-cutout",
      "angular-paper-gothic",
      "shadow-silhouette-wash",
    ].includes(style.profile?.id ?? "")
  )
    entries.push({
      id: "outlines",
      label: "Лишние контуры",
      text: "Construct forms through color or silhouette masses. Retain only necessary local structural lines.",
    });
  return entries;
}
