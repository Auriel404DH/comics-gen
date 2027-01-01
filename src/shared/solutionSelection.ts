import type { Project, Visual } from "./model";
import type { LibraryItem, VisualSolution } from "./resourceSchema";

export const solutionTypes = {
  composition: "Композиция",
  angle: "Ракурс",
  rhythm: "Ритм",
  transition: "Переход",
  text: "Текст",
  effect: "Эффект",
  mixed: "Смешанный",
};
export const solutionStatuses = {
  active: "В работе",
  favorite: "Избранное",
  archived: "Архив",
};
export type SolutionFilter = { query: string; type: string; status: string };

function searchable(solution: VisualSolution) {
  return [
    solution.name,
    solution.description,
    solution.whenToUse,
    solution.take,
    solution.ignore,
    solution.avoid,
    solution.source,
    ...solution.tags,
  ]
    .join(" ")
    .toLocaleLowerCase();
}
export function filterSolutions(items: LibraryItem[], filter: SolutionFilter) {
  const words = filter.query
    .toLocaleLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return items.filter((item) => {
    const solution = item.solution;
    const text = solution
      ? searchable(solution)
      : `${item.name} ${item.description}`.toLocaleLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (!filter.type || solution?.type === filter.type) &&
      (!filter.status || solution?.status === filter.status)
    );
  });
}

const stopWords = new Set(
  "this that with from into then when where which their there these those have will page panel comic scene story character characters source before after через когда чтобы который которая после перед страница страницы кадра кадры комикс персонаж персонажи сцене сцена история можно нужно приём приема прием".split(
    " ",
  ),
);
function tokens(text: string) {
  return [
    ...new Set(
      (
        text
          .toLocaleLowerCase()
          .replace(/ё/g, "е")
          .match(/[\p{L}\p{N}]+/gu) ?? []
      ).filter((word) => word.length > 3 && !stopWords.has(word)),
    ),
  ];
}
function matches(words: string[], context: string[]) {
  return words.filter((word) =>
    context.some(
      (other) =>
        word === other ||
        (word.length >= 5 &&
          other.length >= 5 &&
          word.slice(0, 5) === other.slice(0, 5)),
    ),
  );
}

export function solutionPageContext(project: Project, visual: Visual) {
  const pages = project.pages.filter((page) => !page.excluded);
  const index = pages.findIndex((page) => page.id === visual.id);
  const neighbors = [pages[index - 1], pages[index + 1]].filter(Boolean);
  return {
    task: visual.brief ?? "",
    script: project.script?.pages.find((page) => page.id === visual.id),
    purpose: visual.solutionPreferences?.purpose ?? "",
    neighboringSolutions: neighbors.flatMap(
      (page) => page.visualSolutions ?? [],
    ),
  };
}

export function recommendSolutions(
  project: Project,
  visual: Visual,
  items: LibraryItem[],
) {
  const context = solutionPageContext(project, visual);
  const words = tokens(
    [context.task, context.purpose, JSON.stringify(context.script ?? "")].join(
      " ",
    ),
  );
  const unavailable = new Set([
    ...(visual.solutionPreferences?.excludedIds ?? []),
    ...(visual.visualSolutions ?? []).map((item) => item.id),
    ...context.neighboringSolutions.map((item) => item.id),
  ]);
  return items
    .flatMap((item) => {
      const solution = item.solution;
      if (
        !solution ||
        solution.status === "archived" ||
        unavailable.has(item.id)
      )
        return [];
      if (matches(tokens(solution.avoid), words).length) return [];
      const matched = matches(
        tokens(
          [
            solution.name,
            solution.description,
            solution.whenToUse,
            solution.take,
            ...solution.tags,
          ].join(" "),
        ),
        words,
      );
      if (!matched.length) return [];
      const score =
        matched.length +
        matches(tokens(solution.whenToUse), words).length * 3 +
        matches(tokens(solution.tags.join(" ")), words).length * 2;
      return [
        {
          item,
          score,
          reason:
            `Совпадения с задачей: ${matched.slice(0, 5).join(", ")}. ${solution.whenToUse}`.trim(),
        },
      ];
    })
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, 2);
}
