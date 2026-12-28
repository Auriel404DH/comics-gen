import { ReferenceEditor } from "../frames/ReferenceEditor";
import type { Project, Character } from "../../shared/model";
import { uid } from "../../shared/model";
import { changeProject, showError } from "../projects/projectStore";
import { updateStory, updateFrameScript } from "./storyCommands";
import { FrameVisualFields } from "./FrameVisualFields";
export function ScriptEditor({ project: p }: { project: Project }) {
  const story = (
    key: "title" | "idea" | "plot" | "setting" | "details",
    value: string,
  ) => changeProject((q) => updateStory(q, { [key]: value }));
  return (
    <div className="form-area">
      <span className="eyebrow">КОНТЕКСТ ИСТОРИИ</span>
      <h1>Сценарий</h1>
      {(
        [
          ["title", "Название"],
          ["idea", "Исходная идея"],
          ["plot", "Сюжет"],
          ["setting", "Сеттинг"],
          ["details", "Общие детали"],
        ] as const
      ).map(([key, title]) => (
        <div key={key}>
          <label>{title} · English</label>
          {key === "title" ? (
            <input
              value={p.story[key]}
              onChange={(e) => story(key, e.target.value)}
            />
          ) : (
            <textarea
              value={p.story[key]}
              onChange={(e) => story(key, e.target.value)}
            />
          )}
        </div>
      ))}
      <label>Желаемое число кадров · необязательно</label>
      <div className="row">
        <input
          type="number"
          placeholder="От"
          min={1}
          value={p.story.requestedFrameRange?.min ?? ""}
          onChange={(e) =>
            changeProject((q) => {
              const n = Number(e.target.value);
              q.story.requestedFrameRange =
                n > 0
                  ? {
                      min: n,
                      max: Math.max(n, q.story.requestedFrameRange?.max ?? n),
                    }
                  : undefined;
              return q;
            })
          }
        />
        <input
          type="number"
          placeholder="До"
          min={p.story.requestedFrameRange?.min ?? 1}
          value={p.story.requestedFrameRange?.max ?? ""}
          onChange={(e) =>
            changeProject((q) => {
              if (q.story.requestedFrameRange)
                q.story.requestedFrameRange.max = Math.max(
                  q.story.requestedFrameRange.min,
                  Number(e.target.value),
                );
              return q;
            })
          }
        />
      </div>
      {(["characters", "locations"] as const).map((kind) => (
        <section key={kind}>
          <div className="divider" />
          <h2>{kind === "characters" ? "Персонажи" : "Места действия"}</h2>
          <p className="muted">
            Только внутри этой истории. Никаких отдельных ракурсов или поз.
          </p>
          {p.story[kind].map((c, index) => (
            <div className="card" key={c.id} style={{ marginBottom: 12 }}>
              <input
                aria-label="Имя"
                value={c.name}
                onChange={(e) =>
                  changeProject((q) => {
                    q.story[kind][index].name = e.target.value;
                    return q;
                  })
                }
              />
              <label>Описание · English</label>
              <textarea
                value={c.description}
                onChange={(e) =>
                  changeProject((q) => {
                    q.story[kind][index].description = e.target.value;
                    return q;
                  })
                }
              />
              <ReferenceEditor
                project={p}
                ids={c.assetIds}
                onChange={(ids, a) =>
                  changeProject((q) => {
                    if (a) q.assets[a.id] = a;
                    q.story[kind][index].assetIds = ids;
                    return q;
                  })
                }
              />
              <button
                onClick={() =>
                  window.comics
                    .saveText(
                      `${c.name || "description"}.txt`,
                      `${c.name}\n\n${c.description}`,
                    )
                    .catch(showError)
                }
              >
                Экспорт описания
              </button>
            </div>
          ))}
          <button
            onClick={() =>
              changeProject((q) => {
                q.story[kind].push({
                  id: uid(),
                  name: "",
                  description: "",
                  assetIds: [],
                });
                return q;
              })
            }
          >
            ＋ {kind === "characters" ? "Персонаж" : "Локация"}
          </button>
        </section>
      ))}
      {p.pages.map((page, pi) => (
        <section key={page.id}>
          <div className="divider" />
          <h2>Страница {pi + 1}</h2>
          {page.frameIds.map((id, fi) => {
            const f = p.frames[id];
            return (
              <div className="card" key={id} style={{ marginBottom: 15 }}>
                <h3>Кадр {fi + 1}</h3>
                <label>Действие · English</label>
                <p className="muted">
                  Что физически происходит: кто и что делает.
                </p>
                <textarea
                  value={f.action}
                  onChange={(e) =>
                    changeProject((q) =>
                      updateFrameScript(q, id, { action: e.target.value }),
                    )
                  }
                />
                <label>Композиция</label>
                <p className="muted">
                  Как это видит читатель: план, ракурс, видимые детали и
                  свободное пространство.
                </p>
                <textarea
                  value={f.composition}
                  onChange={(e) =>
                    changeProject((q) =>
                      updateFrameScript(q, id, { composition: e.target.value }),
                    )
                  }
                />
                <FrameVisualFields
                  frame={f}
                  onChange={(patch) =>
                    changeProject((q) => updateFrameScript(q, id, patch))
                  }
                />
                {(["characterIds", "locationIds"] as const).map((key) => (
                  <div key={key}>
                    <label>
                      {key === "characterIds"
                        ? "Персонажи кадра"
                        : "Локации кадра"}
                    </label>
                    <select
                      multiple
                      value={f[key]}
                      onChange={(e) =>
                        changeProject((q) =>
                          updateFrameScript(q, id, {
                            [key]: Array.from(e.target.selectedOptions).map(
                              (o) => o.value,
                            ),
                          }),
                        )
                      }
                    >
                      {p.story[
                        key === "characterIds" ? "characters" : "locations"
                      ].map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name || c.id}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {f.texts.map((t, ti) => (
                  <div className="text-element" key={t.id}>
                    <select
                      value={t.kind}
                      onChange={(e) =>
                        changeProject((q) => {
                          q.frames[id].texts[ti].kind = e.target
                            .value as typeof t.kind;
                          return q;
                        })
                      }
                    >
                      <option value="dialogue">Реплика</option>
                      <option value="caption">Рассказчик</option>
                      <option value="sfx">Звуковой эффект</option>
                    </select>
                    <textarea
                      value={t.text}
                      onChange={(e) =>
                        changeProject((q) => {
                          q.frames[id].texts[ti].text = e.target.value;
                          return q;
                        })
                      }
                    />
                    <button
                      className="danger"
                      onClick={() =>
                        changeProject((q) => {
                          q.frames[id].texts.splice(ti, 1);
                          return q;
                        })
                      }
                    >
                      Удалить текст
                    </button>
                  </div>
                ))}
                <button
                  onClick={() =>
                    changeProject((q) => {
                      q.frames[id].texts.push({
                        id: uid(),
                        kind: "dialogue",
                        text: "",
                      });
                      return q;
                    })
                  }
                >
                  ＋ Текст
                </button>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
