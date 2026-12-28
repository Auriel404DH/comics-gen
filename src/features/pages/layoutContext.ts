import type { Frame, Project, LayoutPreset } from "../../shared/model";
export type LayoutSuggestion = LayoutPreset & {
  seed: number;
  reason: string;
  score: number;
};
function shotFeatures(frame: Frame) {
  const composition = (frame.shotType ?? frame.composition).toLowerCase(),
    action = frame.action.toLowerCase();
  const detail =
    frame.panelRole === "detail" ||
    /close.?up|detail|insert|крупный|деталь/.test(composition);
  const wide =
    !detail &&
    (frame.panelRole === "establishing" ||
      /wide|long shot|landscape|establishing|panoram|общий|панорам|дальний/.test(
        composition,
      ));
  const tall = /low angle|low,|tower|vertical|portrait|вертик|снизу/.test(
    `${composition} ${frame.cameraAngle ?? ""}`,
  );
  const reveal =
    /reveal|emerges|appears|enormous|gigant|final|внезап|появля|огромн|финал/.test(
      action + " " + composition,
    );
  return { wide, detail, tall, reveal };
}
function narrativeWeight(frame: Frame): number {
  return (
    { low: -0.4, medium: 0, high: 1.4 }[frame.narrativeImportance ?? "medium"] +
    { low: 0, medium: 0.15, high: 0.35 }[frame.emotionalIntensity ?? "low"] +
    { slow: 0.3, steady: 0, fast: -0.15 }[frame.pacing ?? "steady"] +
    (frame.panelRole === "reveal" ? 0.55 : 0)
  );
}
function shotNote(
  wide: boolean,
  detail: boolean,
  words: number,
  index: number,
): string {
  if (wide) return `Общий план: кадр ${index + 1}`;
  if (detail) return `Деталь: кадр ${index + 1}`;
  if (words > 15) return `Место для реплик: кадр ${index + 1}`;
  return "";
}
const roleAspect = {
  establishing: 2.1,
  action: 1.35,
  reaction: 1,
  detail: 1.1,
  dialogue: 1.4,
  transition: 2,
  reveal: 1.6,
  atmospheric: 1.8,
  "parallel-action": 1.2,
};
export function describeShot(frame: Frame, index: number, total: number) {
  const { wide, detail, tall, reveal } = shotFeatures(frame);
  const words = frame.texts.reduce(
    (n, t) => n + t.text.split(/\s+/).filter(Boolean).length,
    0,
  );
  return {
    wide,
    detail,
    words,
    aspect:
      frame.preferredAspectRatio ??
      (frame.panelRole ? roleAspect[frame.panelRole] : undefined) ??
      (tall ? 0.72 : wide ? 2.1 : detail ? 1.1 : 1.35),
    weight:
      1 +
      (wide ? 0.65 : 0) +
      (reveal ? 0.55 : 0) +
      Math.min(1.2, words / 45) +
      (index === total - 1 ? 0.2 : 0) +
      narrativeWeight(frame),
    note: shotNote(wide, detail, words, index),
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
