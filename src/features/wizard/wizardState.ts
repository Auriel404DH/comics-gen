import type { Project } from "../../shared/model";
export const wizardSteps = [
  { id: "idea", title: "Идея", hint: "С чего начинается история" },
  { id: "styles", title: "Стиль", hint: "Выберите визуальный язык" },
  {
    id: "scenario",
    title: "Сценарий",
    hint: "Подготовьте и проверьте историю",
  },
  { id: "pages", title: "Страницы", hint: "Найдите композицию" },
  { id: "images", title: "Изображения", hint: "Один кадр за другим" },
  { id: "finish", title: "Текст и выпуск", hint: "Соберите готовый комикс" },
] as const;
export type WizardStep = (typeof wizardSteps)[number]["id"];
export function nextWizardFrame(
  project: Project,
  currentId?: string,
): string | undefined {
  const ids = project.pages.flatMap((page) => page.frameIds);
  const index = ids.indexOf(currentId ?? "");
  const ordered = [
    ...ids.slice(index + 1),
    ...ids.slice(0, Math.max(0, index)),
  ];
  return ordered.find((id) => {
    const frame = project.frames[id];
    return !frame.variants.some(
      (variant) =>
        variant.id === frame.activeVariantId && variant.review === "approved",
    );
  });
}
export function resumeWizardStep(
  project: Project,
  saved?: unknown,
): WizardStep {
  const known = wizardSteps.find((step) => step.id === saved);
  if (known) return known.id;
  const frames = project.pages.flatMap((page) =>
    page.frameIds.map((id) => project.frames[id]),
  );
  if (!frames.length) return "idea";
  return frames.some(
    (frame) =>
      !frame.variants.some(
        (variant) =>
          variant.id === frame.activeVariantId && variant.review === "approved",
      ),
  )
    ? "images"
    : "finish";
}
