import type { Frame, Project, LayoutPreset } from "../../shared/model";
export type LayoutSuggestion = LayoutPreset & {
  seed: number;
  reason: string;
  score: number;
};
export function describeShot(frame: Frame, index: number, total: number) {
  const composition = frame.composition.toLowerCase(),
    action = frame.action.toLowerCase();
  const wide =
    /wide|long shot|landscape|establishing|panoram|общий|панорам|дальний/.test(
      composition,
    );
  const detail = /close.?up|detail|insert|крупный|деталь/.test(composition);
  const tall = /low angle|low,|tower|vertical|portrait|вертик|снизу/.test(
    composition,
  );
  const reveal =
    /reveal|emerges|appears|enormous|gigant|final|внезап|появля|огромн|финал/.test(
      action + " " + composition,
    );
  const words = frame.texts.reduce(
    (n, t) => n + t.text.split(/\s+/).filter(Boolean).length,
    0,
  );
  return {
    wide,
    detail,
    words,
    aspect: tall ? 0.72 : wide ? 2.1 : detail ? 1.1 : 1.35,
    weight:
      1 +
      (wide ? 0.65 : 0) +
      (reveal ? 0.55 : 0) +
      Math.min(1.2, words / 45) +
      (index === total - 1 ? 0.2 : 0),
    note: wide
      ? `Общий план: кадр ${index + 1}`
      : detail
        ? `Деталь: кадр ${index + 1}`
        : words > 15
          ? `Место для реплик: кадр ${index + 1}`
          : "",
  };
}
export function layoutContext(project: Project, pageId: string, seed: number) {
  const page = project.pages.find((s) => s.id === pageId);
  if (!page) throw Error("Страница не найдена");
  if (!Number.isSafeInteger(seed) || seed < 0)
    throw Error("Неверный номер генерации");
  const ids = page.frameIds,
    n = ids.length;
  const shots = ids.map((id, i) => describeShot(project.frames[id], i, n));
  return {
    project,
    page,
    seed,
    ids,
    n,
    shots,
    w: 1080 - 2 * page.margin,
    h: 1920 - 2 * page.margin,
    g: page.gutter,
  };
}
export type LayoutContext = ReturnType<typeof layoutContext>;
