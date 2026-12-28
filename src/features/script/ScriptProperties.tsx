import type { Project } from "../../shared/model";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
import { StyleTextDefaults } from "../styles/StyleTextDefaults";
import { ReferenceEditor } from "../frames/ReferenceEditor";
import { createStyleCopy } from "../styles/styleService";
import { buildContextPackage } from "../prompts/contextPackage";
import { buildStoryPromptBundle } from "../prompts/storyPromptBundle";
import { buildStyleTestPrompt } from "../prompts/buildPrompt";
export function ScriptProperties({
  project: p,
  run: action,
  onChooseStyle,
  onScenario,
}: {
  project: Project;
  run: (work: () => Promise<void>) => Promise<void>;
  onChooseStyle: () => void;
  onScenario: () => void;
}) {
  return (
    <>
      <div className="section-label">СТИЛЬ И ЗАПРОСЫ</div>
      <h3>{p.style.name}</h3>
      <label>Визуальный стиль · English</label>
      <textarea
        disabled={p.styleLocked}
        value={p.style.description}
        onChange={(e) =>
          changeProject((q) => {
            if (!q.styleLocked) q.style.description = e.target.value;
            return q;
          })
        }
      />
      <label>Название стиля</label>
      <input
        disabled={p.styleLocked}
        value={p.style.name}
        onChange={(e) =>
          changeProject((q) => {
            if (!q.styleLocked) q.style.name = e.target.value;
            return q;
          })
        }
      />
      <button
        style={{ marginTop: 10 }}
        disabled={p.styleLocked}
        onClick={() => onChooseStyle()}
      >
        Выбрать из библиотеки
      </button>
      <StyleTextDefaults
        style={p.style}
        disabled={p.styleLocked}
        onChange={(style) =>
          changeProject((q) => {
            if (!q.styleLocked) q.style = style;
            return q;
          })
        }
      />
      <label>Примеры стиля</label>
      <ReferenceEditor
        disabled={p.styleLocked}
        project={p}
        ids={p.style.exampleAssetIds}
        onChange={(ids, a) =>
          changeProject((q) => {
            if (q.styleLocked) return q;
            if (a) q.assets[a.id] = a;
            q.style.exampleAssetIds = ids;
            return q;
          })
        }
      />
      <div className="stack" style={{ marginTop: 15 }}>
        <button
          onClick={() =>
            action(async () => {
              await flushProject();
              await window.comics.saveStyle(
                p.style.profile?.id === p.style.id
                  ? createStyleCopy(p.style)
                  : p.style,
              );
            })
          }
        >
          {p.style.profile?.id === p.style.id
            ? "Сохранить копию стиля в библиотеку"
            : "Сохранить стиль в библиотеку"}
        </button>
        <button
          onClick={() =>
            window.comics
              .copyText(buildStyleTestPrompt(p.style))
              .catch(showError)
          }
        >
          Копировать тестовый запрос стиля
        </button>
        <button className="primary" onClick={() => onScenario()}>
          Запрос сценария
        </button>
        <button
          onClick={() =>
            window.comics.copyText(buildContextPackage(p)).catch(showError)
          }
        >
          Копировать контекст чата
        </button>
        <button
          disabled={!p.pages.length}
          onClick={() =>
            action(async () => {
              await flushProject();
              const bundle = buildStoryPromptBundle(p);
              await window.comics.saveBundle(
                bundle.text,
                bundle.references.map((r) => r.assetId),
                bundle.references,
              );
            })
          }
        >
          Пакет всей истории
        </button>
      </div>
      <label>Общие референсы</label>
      <ReferenceEditor
        project={p}
        ids={p.story.assetIds}
        onChange={(ids, a) =>
          changeProject((q) => {
            if (a) q.assets[a.id] = a;
            q.story.assetIds = ids;
            return q;
          })
        }
      />
      <p className="muted">
        Все запросы отправляются вручную в чат этой истории.
      </p>
    </>
  );
}
