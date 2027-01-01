import { useEffect, useState } from "react";
import type { SolutionRevision } from "../../shared/solutionHistory";
import { showError } from "../projects/projectStore";

export function useResourceHistory(
  kind: "style" | "solution",
  id: string,
  saved: boolean,
) {
  const [history, setHistory] = useState<SolutionRevision[]>([]);
  useEffect(() => {
    let active = true;
    if (!saved) return;
    const load =
      kind === "style"
        ? window.comics.listStyleHistory
        : window.comics.listSolutionHistory;
    void load(id)
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch(showError);
    return () => {
      active = false;
    };
  }, [kind, id, saved]);
  return history;
}
