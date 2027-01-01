import { useId, type ReactNode, type KeyboardEvent } from "react";

export type InspectorTab =
  "page" | "text" | "continuity" | "prompt" | "history";
type InspectorPanel = { id: InspectorTab; label: string; content: ReactNode };
export function PageInspector({
  title,
  version,
  status,
  active,
  onChange,
  panels,
  actions,
}: {
  title: string;
  version: string;
  status: string;
  active: InspectorTab;
  onChange: (tab: InspectorTab) => void;
  panels: InspectorPanel[];
  actions: ReactNode;
}) {
  const id = useId();
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number> = {
      ArrowRight: (index + 1) % panels.length,
      ArrowLeft: (index + panels.length - 1) % panels.length,
      Home: 0,
      End: panels.length - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(panels[next].id);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [next]?.focus();
  };
  return (
    <aside
      className="page-properties page-inspector"
      aria-label="Настройки страницы"
    >
      <header className="inspector-header">
        <div className="inspector-title">
          <h2>{title}</h2>
          <span
            className="inspector-status"
            data-approved={status === "Утверждена"}
          >
            {status}
          </span>
        </div>
        <p className="inspector-version">{version}</p>
        <div className="inspector-actions">{actions}</div>
      </header>
      <div
        className="inspector-tabs"
        role="tablist"
        aria-label="Разделы настроек страницы"
      >
        {panels.map((panel, index) => (
          <button
            key={panel.id}
            id={`${id}-tab-${panel.id}`}
            role="tab"
            aria-selected={active === panel.id}
            aria-controls={`${id}-panel-${panel.id}`}
            tabIndex={active === panel.id ? 0 : -1}
            onKeyDown={(event) => navigate(event, index)}
            onClick={() => onChange(panel.id)}
          >
            {panel.label}
          </button>
        ))}
      </div>
      <div className="inspector-body">
        {panels.map((panel) => (
          <div
            key={panel.id}
            role="tabpanel"
            id={`${id}-panel-${panel.id}`}
            aria-labelledby={`${id}-tab-${panel.id}`}
            hidden={active !== panel.id}
            tabIndex={0}
          >
            {panel.content}
          </div>
        ))}
      </div>
    </aside>
  );
}
