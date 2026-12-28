import type { PanelLayout } from "../../shared/model";
import type { PanelBorder } from "../../shared/panelEngineSchema";
import {
  borderPreset,
  borderNames,
  effectiveBorder,
} from "../pages/panelBorder";
export function BorderControls({
  panel,
  onChange,
}: {
  panel: PanelLayout;
  onChange: (p: Partial<PanelLayout>) => void;
}) {
  const border = effectiveBorder(panel);
  const change = (patch: Partial<PanelBorder>) =>
    onChange({ border: { ...border, ...patch } });
  return (
    <details>
      <summary>Пресет и характер рамки</summary>
      <label>
        Пресет рамки
        <select
          aria-label="Пресет рамки"
          value={
            panel.border?.preset ??
            (panel.borderWidth ? "classic" : "borderless")
          }
          onChange={(e) =>
            onChange(
              borderPreset(
                e.target.value as PanelBorder["preset"],
                border.seed,
              ),
            )
          }
        >
          {Object.entries(borderNames).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={border.enabled}
          onChange={(e) => change({ enabled: e.target.checked })}
        />
        Показывать рамку
      </label>
      <label>
        Прозрачность рамки
        <input
          aria-label="Прозрачность рамки"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={border.opacity}
          onChange={(e) => change({ opacity: Number(e.target.value) })}
        />
      </label>
      <label>
        Углы рамки
        <select
          aria-label="Углы рамки"
          value={border.corner}
          onChange={(e) =>
            change({ corner: e.target.value as PanelBorder["corner"] })
          }
        >
          <option value="miter">Острые</option>
          <option value="round">Скруглённые</option>
          <option value="bevel">Скошенные</option>
        </select>
      </label>
      <label>
        Характер края
        <select
          aria-label="Характер края"
          value={border.edge}
          onChange={(e) =>
            change({ edge: e.target.value as PanelBorder["edge"] })
          }
        >
          <option value="solid">Ровный</option>
          <option value="ink">Тушь</option>
          <option value="soft">Мягкая графика</option>
          <option value="paper">Бумага</option>
        </select>
      </label>
      <label>
        Неровность рамки
        <input
          aria-label="Неровность рамки"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={border.roughness}
          onChange={(e) => change({ roughness: Number(e.target.value) })}
        />
      </label>
      <button onClick={() => change({ seed: (border.seed + 1) >>> 0 })}>
        Другой рисунок края
      </button>
    </details>
  );
}
