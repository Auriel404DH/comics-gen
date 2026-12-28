import { useMemo } from "react";
import type { Page } from "../../shared/model";
import { panelAppearance } from "../pages/panelLayout";
import { validateLayout } from "../pages/layoutValidation";
const messages: Record<string, string> = {
  geometry: "некорректный контур",
  coverage: "есть непокрытая область вне промежутков",
  overlap: "основные области пересекаются",
  size: "есть слишком узкая или маленькая панель",
  "reading-order": "нужно проверить порядок чтения",
  visibility: "большая часть кадра скрыта другим кадром",
};
export function LayoutWarnings({ page }: { page: Page }) {
  const result = useMemo(() => {
    if (!page.frameIds.length || page.templateId !== "custom") return undefined;
    const m = page.margin;
    return validateLayout(
      page.frameIds.map((id) => panelAppearance(page, id)),
      { x: m, y: m, width: 1080 - m * 2, height: 1920 - m * 2 },
      page.gutter,
    );
  }, [page]);
  if (!result || result.valid) return null;
  return (
    <p role="status" className="warning small">
      Проверьте разметку:{" "}
      {result.issues.map((issue) => messages[issue]).join("; ")}. Для
      намеренного наложения укажите назначение панели; пустую область проверьте
      вручную или подберите другой вариант.
    </p>
  );
}
